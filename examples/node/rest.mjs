#!/usr/bin/env node
// API REST HallesX v1 : exemple en Node.js 18 ou plus, sans dépendance.
//
// Usage :   node examples/node/rest.mjs [recherche]
// Exemple : node examples/node/rest.mjs tomate
//
// Trois appels :
//   1. GET /api/v1/products          catalogue et cours, filtré localement sur la recherche
//   2. GET /api/v1/products/{slug}   relevés officiels par marché du premier produit coté
//   3. GET /api/v1/halles            marchés de gros et mercuriale rattachée

const BASE = "https://hallesx.com/api/v1";
const HEADERS = { Accept: "application/json", "User-Agent": "hallesx-api-example/1.0" };

async function get(path) {
  const res = await fetch(BASE + path, { headers: HEADERS });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`GET ${path} : HTTP ${res.status} ${body?.error ?? ""}`.trim());
  return body;
}

/** comparaison sans accents ni majuscules */
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const eur = (n) => (typeof n === "number" ? `${n.toFixed(2)} €` : "-");

function cut(s, max) {
  s = String(s ?? "-");
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

/** imprime un tableau aligné : columns = [[titre, clé ou fonction, largeur max, "right"?]] */
function table(rows, columns) {
  const cells = rows.map((r) => columns.map(([, get, max]) => cut(typeof get === "function" ? get(r) : r[get], max)));
  const widths = columns.map(([title], i) => Math.max(title.length, ...cells.map((c) => c[i].length)));
  const line = (vals) =>
    vals.map((v, i) => (columns[i][3] === "right" ? v.padStart(widths[i]) : v.padEnd(widths[i]))).join("  ");
  console.log(line(columns.map(([title]) => title)));
  console.log(widths.map((w) => "-".repeat(w)).join("  "));
  for (const c of cells) console.log(line(c));
}

async function main() {
  const query = process.argv[2] ?? "tomate";

  // 1. le catalogue : un seul appel, puis un filtre local
  const products = await get("/products");
  const found = products.filter((p) => norm(p.name).includes(norm(query)) || p.slug.includes(norm(query)));
  console.log(`\n${found.length} produit(s) pour « ${query} » sur ${products.length} au catalogue\n`);
  if (found.length === 0) return;
  table(found, [
    ["Produit", "name", 30],
    ["Slug", "slug", 32],
    ["Prix", (p) => eur(p.price), 10, "right"],
    ["Unité", "unit", 9],
    ["Statut", "price_status", 9],
    ["Séance", (p) => p.session_date ?? "-", 10],
  ]);
  console.log("\nStatut : officiel = séance de moins de 21 jours ; ancien = dernier relevé plus ancien ;");
  console.log("indicatif = aucune série officielle, le prix n'est pas une cotation.");

  // 2. le détail du premier produit adossé à une série officielle
  const quoted = found.find((p) => p.price_status !== "indicatif");
  if (!quoted) return;
  const detail = await get(`/products/${encodeURIComponent(quoted.slug)}`);
  console.log(`\n${detail.product.name} : ${eur(detail.quote.price)} / ${detail.product.unit} (${detail.price_status}, séance du ${detail.session_date})`);
  if (detail.reference) console.log(`Série de référence : ${detail.reference.label}, ${detail.reference.market}`);
  console.log(`Relevés officiels des 21 derniers jours sur ${detail.markets.length} marché(s) français, du moins cher au plus cher :\n`);
  table(detail.markets.slice(0, 10), [
    ["Marché", "market", 34],
    ["Libellé RNM", "label", 44],
    ["Séance", "session_date", 10],
    ["Prix", (m) => eur(m.price), 10, "right"],
  ]);
  if (detail.markets.length > 10) console.log(`… et ${detail.markets.length - 10} autre(s).`);
  console.log("Les libellés diffèrent (origine, catégorie, calibre, emballage) : comparez ce qui est comparable.");

  // 3. les marchés de gros suivis, avec le prix du produit sur leur mercuriale quand elle le cote
  const halles = await get("/halles");
  console.log(`\nMarchés de gros suivis (${halles.length}) et ${detail.product.name.toLowerCase()} sur leur mercuriale :\n`);
  table(halles, [
    ["Marché de gros", "name", 32],
    ["Ville", "city", 14],
    ["Mercuriale", (h) => h.mercuriale ?? "-", 22],
    ["Prix", (h) => eur(detail.markets.find((m) => m.market_slug === h.mercuriale)?.price), 10, "right"],
  ]);
  console.log("\nSource des prix : RNM / FranceAgriMer, via https://hallesx.com");
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
