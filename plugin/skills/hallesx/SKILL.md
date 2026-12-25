---
name: hallesx
description: French wholesale prices for fresh produce (official RNM / FranceAgriMer market reports), the directory of organic producers in France, EGalim suppliers for canteens, and sourced guides on French rules for canteens and food sales. Use when a task needs a French wholesale price, a market report (mercuriale), organic producers by département or product, or an answer on EGalim, public food procurement, labels, traceability or invoicing in France.
---

# HallesX

HallesX is read-only and free. There is no account, no key and nothing to pay.

## Where to call

- MCP server: `https://hallesx.com/api/mcp` (Streamable HTTP, JSON-RPC by POST, no session).
- REST API: `https://hallesx.com/api/v1`, described in `https://hallesx.com/openapi.json`.
- Everything in one file: `https://hallesx.com/llms-full.txt`.

If the MCP server is not connected, add it:

```sh
claude mcp add --transport http hallesx https://hallesx.com/api/mcp
```

Without MCP, call the REST API with plain `GET` requests.

## How to work

1. **A price.** Call `search_products` to find the product slug, then `get_product_prices`. In REST: `/products`, then `/products/{slug}`.
2. **A whole market.** Call `list_markets`, then `get_mercuriale` with the market slug. In REST: `/markets`, then `/mercuriale/{market}` (add `?format=csv` for a spreadsheet).
3. **Producers.** Call `list_productions` for the valid production slugs of a département, then `search_producers`. In REST: `/producers?dept=26&q=miel`.
4. **A canteen looking for suppliers.** Call `get_egalim_suppliers` with the département.
5. **A rule.** Call `search_guides`, then `get_guide`.

## Rules

- Give every price with its market, its exact label and the date of its session. A quote is a price observed at one session, not a tariff and not a live price.
- `price_status` is `officiel` (session within 21 days), `ancien` (older session: say so) or, when there is no official series, `sans_cotation` (MCP) / `indicatif` (REST). In that last case the price is `null`: never invent one.
- Labels differ by variety, origin, category and packaging. Compare like with like across markets.
- Being listed in the directory is not an endorsement. No phone, e-mail, address or position of a producer is returned: do not look for them elsewhere on the user's behalf.
- A guide is a summary of official texts, not legal advice. Cite its sources and its verification date.
- Cite the `hallesx.com` url returned with each result.
- On HTTP 429, wait the seconds given in `Retry-After` (limit: 120 calls a minute), then go on.
- Départements are French codes: `01` to `95`, `2A`, `2B`, `971` to `974`, `976`.
- Answer French users in French.

## What HallesX does not do

It takes no order and no payment, sends no message, certifies nothing and files no declaration. It is not a partner of the markets or of the bodies whose data it reuses.
