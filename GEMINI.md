# HallesX

Use the `hallesx` MCP server when a task needs French wholesale prices for fresh produce, a market report (mercuriale), organic producers in France by département or product, EGalim suppliers for a canteen, or French rules on canteens and food sales. It is read-only and free: no account, no key.

- Give every price with its market, its exact label and the date of its session. A quote is a price observed at one session, not a tariff and not a live price.
- `price_status` is `officiel` (session within 21 days), `ancien` (older session: say so) or `sans_cotation` (no official series: the price is `null`, never invent one).
- Start with `search_products`, then `get_product_prices`. For producers, `list_productions` gives the valid production slugs of a département before `search_producers`.
- Guides are summaries of official texts, not legal advice: cite their sources and verification date.
- Cite the `hallesx.com` url returned with each result. Answer French users in French.
- On HTTP 429, wait the seconds given in `Retry-After` (limit: 120 calls a minute).

Full notice: https://hallesx.com/llms-full.txt
