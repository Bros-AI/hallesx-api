# hallesx-mcp

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-bros-ai-hallesx-api-b8a94f99/badge.svg)](https://www.tensorblock.co/mcp/servers/github-bros-ai-hallesx-api-b8a94f99)

Local (stdio) access to the public [HallesX](https://hallesx.com/mcp) MCP server, for assistants that only start local programs.

HallesX gives French wholesale prices for fresh produce (official RNM / FranceAgriMer market reports), the directory of organic producers, EGalim suppliers for canteens and sourced regulatory guides. It is read-only and free: no account, no key.

```json
{
  "mcpServers": {
    "hallesx": { "command": "npx", "args": ["-y", "hallesx-mcp"] }
  }
}
```

If your assistant accepts a remote server, you do not need this package: give it `https://hallesx.com/api/mcp` (Streamable HTTP).

The program forwards each request to that address and prints the answer. It stores nothing and has no dependency. Node.js 18 or later.

- Tools, arguments and limits: https://hallesx.com/llms-full.txt
- Documentation: https://github.com/Bros-AI/hallesx-api
- Official MCP registry name: `io.github.Bros-AI/hallesx`
- Limit: 120 calls a minute.
