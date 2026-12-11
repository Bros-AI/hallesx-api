#!/usr/bin/env node
// Client MCP minimal pour le serveur HallesX : JSON-RPC 2.0 sur HTTP (transport « Streamable HTTP »),
// Node.js 18 ou plus, sans dépendance.
//
// Usage :   node examples/node/mcp-client.mjs [recherche]
// Exemple : node examples/node/mcp-client.mjs poireau
//
// Déroulé : initialize, notifications/initialized, tools/list, puis tools/call de l'outil search_products.

const ENDPOINT = "https://hallesx.com/api/mcp";
let protocolVersion = null; // fixé par la réponse à initialize
let nextId = 1;

/** envoie un message JSON-RPC ; une notification (sans id) n'attend pas de réponse */
async function rpc(method, params, { notification = false } = {}) {
  const message = { jsonrpc: "2.0", method, ...(params ? { params } : {}), ...(notification ? {} : { id: nextId++ }) };
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "User-Agent": "hallesx-api-example/1.0",
      ...(protocolVersion ? { "MCP-Protocol-Version": protocolVersion } : {}),
    },
    body: JSON.stringify(message),
  });
  if (res.status === 429) throw new Error(`Limite atteinte : réessayez dans ${res.headers.get("retry-after") ?? 60} s.`);
  if (notification) {
    if (res.status !== 202) throw new Error(`${method} : HTTP ${res.status} inattendu`);
    return null;
  }
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) throw new Error(`${method} : réponse ${type || "sans type"} non prise en charge par cet exemple`);
  const body = await res.json();
  if (body.error) throw new Error(`${method} : erreur JSON-RPC ${body.error.code} ${body.error.message}`);
  return body.result;
}

function table(rows, columns) {
  const cells = rows.map((r) => columns.map(([, get]) => String(get(r) ?? "-")));
  const widths = columns.map(([title], i) => Math.max(title.length, ...cells.map((c) => c[i].length)));
  const line = (vals) => vals.map((v, i) => v.padEnd(widths[i])).join("  ");
  console.log(line(columns.map(([title]) => title)));
  console.log(widths.map((w) => "-".repeat(w)).join("  "));
  for (const c of cells) console.log(line(c));
}

async function main() {
  const query = process.argv[2] ?? "poireau";

  const init = await rpc("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "hallesx-api-example", version: "1.0.0" },
  });
  protocolVersion = init.protocolVersion;
  console.log(`Serveur : ${init.serverInfo.title} ${init.serverInfo.version}, protocole ${protocolVersion}`);
  await rpc("notifications/initialized", undefined, { notification: true });

  const { tools } = await rpc("tools/list");
  console.log(`Outils (${tools.length}) : ${tools.map((t) => t.name).join(", ")}\n`);

  const result = await rpc("tools/call", { name: "search_products", arguments: { query, limit: 5 } });
  // le résultat est donné deux fois : en texte JSON (content) et en objet (structuredContent)
  const data = result.structuredContent ?? JSON.parse(result.content[0].text);
  if (result.isError) {
    console.log(`L'outil a refusé : ${data.error}, ${data.message} ${data.next_step}`);
    return;
  }
  console.log(`search_products « ${query} » : ${data.returned} sur ${data.count}\n`);
  table(data.products, [
    ["Produit", (p) => p.name],
    ["Prix (€)", (p) => (p.price_eur === null ? "-" : p.price_eur.toFixed(2))],
    ["Unité", (p) => p.unit],
    ["Statut", (p) => p.price_status],
    ["Séance", (p) => p.session_date],
    ["Marché de référence", (p) => p.reference_market],
  ]);
  console.log(`\n${data.unit_note}\nSource : ${data.source}`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
