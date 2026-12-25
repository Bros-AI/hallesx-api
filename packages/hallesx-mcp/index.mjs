#!/usr/bin/env node
// hallesx-mcp: a local (stdio) door to the public HallesX MCP server.
// It forwards each JSON-RPC line from stdin to https://hallesx.com/api/mcp and prints the answer.
// No account, no key, nothing stored. Node 18 or later, no dependency.
import { createInterface } from "node:readline";

const ENDPOINT = process.env.HALLESX_MCP_URL || "https://hallesx.com/api/mcp";
const out = (msg) => process.stdout.write(JSON.stringify(msg) + "\n");
const fail = (id, message) => out({ jsonrpc: "2.0", id: id ?? null, error: { code: -32000, message } });

async function forward(line) {
  let msg;
  try { msg = JSON.parse(line); } catch { return fail(null, "Invalid JSON received on stdin."); }
  const id = Array.isArray(msg) ? null : msg.id;
  const isNotification = !Array.isArray(msg) && msg.id === undefined;
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": "hallesx-mcp" },
      body: line,
      signal: AbortSignal.timeout(30_000),
    });
    const text = await res.text();
    if (isNotification) return; // a notification gets no answer
    if (res.status === 429) return fail(id, `HallesX rate limit reached. Wait ${res.headers.get("retry-after") || 60} seconds, then go on.`);
    if (!text) return fail(id, `HallesX answered HTTP ${res.status} with no content.`);
    try { out(JSON.parse(text)); } catch { fail(id, `HallesX answered HTTP ${res.status} with a body that is not JSON.`); }
  } catch (e) {
    if (!isNotification) fail(id, `Could not reach ${ENDPOINT}: ${e?.message || e}`);
  }
}

// answers leave in the order the requests came
let queue = Promise.resolve();
createInterface({ input: process.stdin, crlfDelay: Infinity }).on("line", (line) => {
  if (line.trim()) queue = queue.then(() => forward(line));
});
