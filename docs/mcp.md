# Serveur MCP HallesX

Adresse : `https://hallesx.com/api/mcp`

Le serveur MCP (Model Context Protocol) de HallesX donne à un assistant IA les prix de gros officiels, les mercuriales, l'annuaire des producteurs bio, les fournisseurs EGalim par département, les guides réglementaires du site et les offres HallesX. Il est gratuit, en lecture seule, et ne demande aucun compte.

Les exemples ont été relevés le 11 décembre 2026 et sont raccourcis (`…`). Les descriptions et les schémas d'outils sont reproduits tels que le serveur les sert (en anglais) ; les données sont en français.

## Sommaire

- [Transport](#transport)
- [Limites](#limites)
- [Séquence d'un client](#séquence-dun-client)
- [Erreurs](#erreurs)
- [Les outils](#les-outils) : [search_products](#search_products), [get_product_prices](#get_product_prices), [list_markets](#list_markets), [get_mercuriale](#get_mercuriale), [search_producers](#search_producers), [list_productions](#list_productions), [get_egalim_suppliers](#get_egalim_suppliers), [search_guides](#search_guides), [get_guide](#get_guide), [get_offers](#get_offers)
- [Ajouter le serveur à un assistant](#ajouter-le-serveur-à-un-assistant)

## Transport

- **Streamable HTTP, sans état.** Chaque requête `POST` porte un message JSON-RPC 2.0, ou un lot (tableau) de 1 à 20 messages, et reçoit une réponse `application/json`. Le serveur n'ouvre jamais de flux `text/event-stream`.
- **Pas de session.** Aucun en-tête `Mcp-Session-Id` n'est émis ni exigé. Un `tools/call` peut être envoyé seul, sans `initialize` préalable.
- **Pas d'authentification.** Aucune clé, aucun jeton.
- `GET /api/mcp` répond HTTP 405 avec `{"error":"method_not_allowed", …}` : le serveur n'ouvre pas de flux serveur vers client. L'ancien transport « HTTP+SSE » n'est pas proposé.
- `OPTIONS` répond 204 avec les en-têtes CORS : `Access-Control-Allow-Origin: *`, méthodes `POST, OPTIONS`, en-têtes autorisés `Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID`.
- **Versions de protocole** : `2025-06-18`, `2025-03-26` et `2024-11-05`. La réponse à `initialize` reprend la version demandée si elle figure dans cette liste, sinon `2025-06-18`.
- **Méthodes** : `initialize`, `ping`, `tools/list`, `tools/call`. Les notifications (messages sans `id`, comme `notifications/initialized`) sont acceptées sans réponse ; une requête qui ne contient que des notifications reçoit HTTP 202 sans corps. Toute autre méthode reçoit l'erreur `-32601`. Le serveur ne propose ni ressources ni prompts.
- **Capacités annoncées** : `{"tools":{"listChanged":false}}` : la liste des outils ne change pas en cours de connexion.
- Tous les outils portent les annotations `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false`.

## Limites

- 120 requêtes HTTP par minute et par adresse IP. Au-delà : HTTP 429, en-tête `Retry-After: 60`, corps `{"jsonrpc":"2.0","id":null,"error":{"code":-32000,"message":"Rate limit: 120 calls a minute. Wait a minute, then go on."}}`. Attendez la durée indiquée avant de reprendre.
- Corps de requête : 100 000 caractères au plus (au-delà, HTTP 413, `-32600 Request too large`).
- Lot : 20 messages au plus.
- Dans les arguments d'outil, les textes sont coupés à 120 caractères et les `limit` sont ramenés dans les bornes du schéma.

## Séquence d'un client

### initialize

```sh
curl -s https://hallesx.com/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"mon-client","version":"1.0.0"}}}'
```

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2025-06-18",
    "capabilities": { "tools": { "listChanged": false } },
    "serverInfo": { "name": "hallesx", "title": "HallesX", "version": "1.0.0", "websiteUrl": "https://hallesx.com" },
    "instructions": "HallesX gives French wholesale prices for fresh produce, …"
  }
}
```

Le champ `instructions`, tel que servi :

> HallesX gives French wholesale prices for fresh produce, a directory of organic producers, suppliers for canteens under the EGalim law, and sourced regulatory guides. Everything is read-only, free and needs no account. Content is in French: answer French users in French.
>
> Prices: official quotes of the Réseau des nouvelles des marchés (RNM, FranceAgriMer). A quote is an observed price on a given market and date, not a tariff. Always give the session date and the market with a price. Start with search_products to find a product slug, then get_product_prices. price_eur is the last official price of ONE reference series (reference_market, reference_label): quote it with that label. Labels differ by variety, origin, category and packaging, so compare like with like across markets. price_status is "officiel" (session within 21 days), "ancien" (older official session: say so) or "sans_cotation" (no official series: price_eur is null, do not invent one).
>
> Producers: search_producers reads the public Agence Bio register (about 61,000 organic producers). Use list_productions to get valid production slugs for a département. Being listed is not an endorsement by HallesX.
>
> Regulation: search_guides then get_guide. Each guide has a verification date and official sources: cite them, and say the guide is a summary, not legal advice. HallesX certifies nothing and files no declaration for anyone.
>
> Départements are French codes: 01 to 95, 2A, 2B, 971 to 974, 976. Every result carries url (the matching page on hallesx.com): cite it when you use a figure. A null value comes with a reason; never fill it with a guess.

### notifications/initialized

```json
{"jsonrpc":"2.0","method":"notifications/initialized"}
```

Réponse : HTTP 202, corps vide.

### tools/list

```json
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
```

La réponse contient `result.tools`, un tableau de 10 objets `{ name, title, description, inputSchema, annotations }`, détaillés [plus bas](#les-outils).

### tools/call

```json
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"search_products","arguments":{"query":"poireau","limit":2}}}
```

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [{ "type": "text", "text": "{\"count\":1,\"returned\":1,…}" }],
    "structuredContent": { "count": 1, "returned": 1, "…": "…" },
    "isError": false
  }
}
```

Le résultat de l'outil est donné deux fois : sérialisé en JSON dans `content[0].text`, et sous forme d'objet dans `structuredContent`. `isError` vaut `true` quand l'outil refuse la demande (voir [Erreurs](#erreurs)). Les exemples de la suite ne montrent que `structuredContent`.

### En lot

Un tableau de messages reçoit un tableau de réponses (sans entrée pour les notifications) :

```json
[
  {"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"mon-client","version":"1.0.0"}}},
  {"jsonrpc":"2.0","method":"notifications/initialized"},
  {"jsonrpc":"2.0","id":2,"method":"tools/list"}
]
```

## Erreurs

### Erreurs de protocole (JSON-RPC)

| Code | Message | Statut HTTP | Cas |
|---|---|---|---|
| `-32700` | `Parse error` | 400 | corps qui n'est pas du JSON |
| `-32600` | `Invalid Request` | 400 | corps qui n'est ni un objet ni un tableau ; lot vide ou de plus de 20 messages |
| `-32600` | `Invalid Request` | 200 | message muni d'un `id` mais sans `"jsonrpc":"2.0"` ou sans `method` (seul ou dans un lot) |
| `-32600` | `Request too large` | 413 | corps de plus de 100 000 caractères |
| `-32601` | `Method not found: …` | 200 | méthode autre que `initialize`, `ping`, `tools/list`, `tools/call` |
| `-32602` | `Unknown tool: …` | 200 | outil inconnu ; `error.data.tools` donne la liste des noms valides |
| `-32000` | `Rate limit: 120 calls a minute. …` | 429 | limite dépassée, voir [Limites](#limites) |

### Refus d'un outil

Un outil qui refuse une demande ne produit pas d'erreur JSON-RPC : il renvoie un résultat avec `isError: true`, que l'assistant peut lire pour corriger son appel.

```json
{"jsonrpc":"2.0","id":13,"method":"tools/call","params":{"name":"get_product_prices","arguments":{"product":"tomate-inconnue"}}}
```

```json
{
  "error": "not_found",
  "message": "No product \"tomate-inconnue\".",
  "next_step": "Call search_products with the product name to get a valid slug."
}
```

| `error` | Cas |
|---|---|
| `missing_parameter` | paramètre obligatoire absent |
| `invalid_parameter` | valeur refusée (catégorie, département, production inconnus) ou paramètre non prévu par le schéma (`Unknown parameter(s): …`, avec la liste des paramètres acceptés dans `next_step`) |
| `not_found` | produit, marché, guide ou département sans donnée |
| `internal` | erreur du serveur (`next_step` : réessayer une fois) |

## Les outils

| Outil | Rôle |
|---|---|
| `search_products` | chercher un produit et son cours de gros |
| `get_product_prices` | les prix officiels d'un produit, marché par marché |
| `list_markets` | les marchés suivis |
| `get_mercuriale` | la dernière mercuriale d'un marché |
| `search_producers` | chercher des producteurs bio |
| `list_productions` | les productions bio d'un département |
| `get_egalim_suppliers` | les fournisseurs bio et HVE d'un département, pour une cantine |
| `search_guides` | chercher dans les guides réglementaires |
| `get_guide` | lire un guide, avec ses sources officielles |
| `get_offers` | les offres et tarifs de HallesX |

**Champs communs**

- `url` : la page correspondante sur hallesx.com, à citer quand vous reprenez un chiffre.
- `source` : la source des données (par exemple `"RNM / FranceAgriMer (Licence Ouverte)"`).
- `missing` : présent quand une valeur manque, avec la raison. Une valeur `null` n'est pas à remplacer par une estimation.
- Les dates sont au format `AAAA-MM-JJ`.
- **Départements** : codes `01` à `95`, `2A`, `2B`, `971` à `974` et `976` (un chiffre seul est complété : `6` devient `06`).

**Fiche produit** (renvoyée par `search_products` et `get_product_prices`)

| Champ | Type | Sens |
|---|---|---|
| `slug` | string | identifiant du produit |
| `name` | string | nom |
| `category` | string | catégorie, en clair (« Légumes », « Marée »…) |
| `unit` | string | `kg`, `botte`, `barquette` ou `pièce` |
| `price_eur` | number \| null | dernier prix officiel de la série de référence ; `null` si `sans_cotation` |
| `price_status` | string | `officiel` (séance de moins de 21 jours), `ancien` (séance plus ancienne, à signaler) ou `sans_cotation` (aucune série officielle) |
| `session_date` | string \| null | date de la dernière séance de la série de référence |
| `reference_market` | string \| null | marché de la série de référence |
| `reference_label` | string \| null | libellé RNM exact de la série de référence : citez le prix avec ce libellé |
| `missing` | string | seulement si `sans_cotation` : `"No official RNM series for this product."` |
| `url` | string | page du produit |

La série de référence est choisie automatiquement par HallesX parmi les libellés RNM qui décrivent le produit.

---

### search_products

> **Search products and today's wholesale price**
>
> Find fresh products (fruit, vegetables, meat, fish, dairy…) by name and get the current HallesX quote: the last official RNM price of the product's reference series (the market and exact label are returned). Returns the slug to pass to get_product_prices. Without a query, lists products of a category.

```json
{
  "type": "object",
  "properties": {
    "query": { "type": "string", "description": "Product name in French, e.g. \"tomate\", \"poireau\", \"bar\"." },
    "category": {
      "type": "string",
      "enum": ["legumes", "fruits", "herbes", "champignons", "baies", "agrumes", "salades", "tubercules", "maree", "viandes"],
      "description": "Optional category filter."
    },
    "limit": { "type": "integer", "minimum": 1, "maximum": 50, "default": 15 }
  },
  "additionalProperties": false
}
```

- `query` est cherché dans le nom du produit, sans tenir compte des accents ni des majuscules, ou dans son slug. Sans `query` ni `category`, tout le catalogue est parcouru.
- Les produits à cotation `officiel` viennent en premier, puis `ancien`, puis `sans_cotation`.

Réponse : `count` (nombre de produits trouvés), `returned` (nombre renvoyés), `unit_note`, `source`, `products` (fiches produit).

```json
{"name":"search_products","arguments":{"query":"shiitake","limit":1}}
```

```json
{
  "count": 1,
  "returned": 1,
  "unit_note": "price_eur is per unit (kg unless unit says otherwise), excl. VAT, wholesale stage.",
  "source": "RNM / FranceAgriMer (Licence Ouverte)",
  "products": [
    {
      "slug": "shiitake-frais",
      "name": "Shiitaké frais",
      "category": "Champignons",
      "unit": "kg",
      "price_eur": null,
      "price_status": "sans_cotation",
      "session_date": null,
      "reference_market": null,
      "reference_label": null,
      "missing": "No official RNM series for this product.",
      "url": "https://hallesx.com/produit/shiitake-frais"
    }
  ]
}
```

---

### get_product_prices

> **Official prices of one product, market by market**
>
> For one product slug (from search_products), the latest official RNM quote on each wholesale market that lists it: market, exact label quoted, session date, average, min and max price. Use it to compare markets or to justify a price.

```json
{
  "type": "object",
  "properties": {
    "product": { "type": "string", "description": "Product slug, e.g. \"tomate-coeur-de-boeuf\"." }
  },
  "required": ["product"],
  "additionalProperties": false
}
```

- Réponse : la fiche produit, plus `seasons`, `markets_quoting` (nombre de relevés renvoyés), `quotes`, `note`, `source`, et `missing` si aucun marché ne cote le produit.
- `quotes` : au plus 30 relevés, un par marché suivi, de la séance la plus récente à la plus ancienne puis du moins cher au plus cher. Contrairement au champ `markets` de l'API REST, cette liste n'est pas limitée aux 21 derniers jours et inclut les marchés étrangers et les relevés au détail (« Détail GMS ») : le nom du marché l'indique.
- Chaque relevé : `market`, `market_slug`, `label` (libellé exact), `session_date`, `price_eur` (prix moyen), `min_eur`, `max_eur` (`null` si non publiés), `url` (la mercuriale du marché).

```json
{"name":"get_product_prices","arguments":{"product":"poireau"}}
```

```json
{
  "slug": "poireau",
  "name": "Poireau",
  "category": "Légumes",
  "unit": "kg",
  "price_eur": 1.65,
  "price_status": "officiel",
  "session_date": "2026-12-10",
  "reference_market": "MIN d'Avignon-Cavaillon",
  "reference_label": "POIREAU France cat.I",
  "url": "https://hallesx.com/produit/poireau",
  "seasons": ["automne", "hiver"],
  "markets_quoting": 23,
  "quotes": [
    { "market": "MIN de Nantes", "market_slug": "min-nantes", "label": "POIREAU France cat.I colis 10kg", "session_date": "2026-12-11", "price_eur": 1.6, "min_eur": 1.3, "max_eur": 1.8, "url": "https://hallesx.com/mercuriale/min-nantes" },
    { "market": "MIN de Rungis", "market_slug": "rungis", "label": "POIREAU France cat.I", "session_date": "2026-12-11", "price_eur": 1.7, "min_eur": 1.5, "max_eur": 1.8, "url": "https://hallesx.com/mercuriale/rungis" },
    "…",
    { "market": "Cadran Belgique (production)", "market_slug": "cadran-belgique", "label": "POIREAU Belgique cat.I 30-40mm colis 10kg", "session_date": "2026-12-09", "price_eur": 1.07, "min_eur": null, "max_eur": null, "url": "https://hallesx.com/mercuriale/cadran-belgique" },
    "…"
  ],
  "note": "A quote is an observed price for the exact label and date shown, not a tariff. Labels on different markets can differ in variety, origin, category or packaging: compare like with like before averaging.",
  "source": "RNM / FranceAgriMer (Licence Ouverte)"
}
```

---

### list_markets

> **List the wholesale markets with official price lists**
>
> The markets followed (MIN such as Rungis, production basins, national series), with the date of their last session. Returns the slug to pass to get_mercuriale.

```json
{
  "type": "object",
  "properties": {
    "query": { "type": "string", "description": "Optional filter on the market name, e.g. \"rungis\", \"bio\", \"marseille\"." }
  },
  "additionalProperties": false
}
```

- `query` est cherché dans le nom (sans accents ni majuscules) ou dans le slug. Sans `query`, tous les marchés, du plus grand nombre de séances au plus petit.
- Réponse : `count`, `source`, `markets` : `slug`, `name`, `last_session`, `first_session`, `sessions` (nombre de séances conservées), `products_quoted` (nombre de libellés distincts relevés), `url`.

```json
{"name":"list_markets","arguments":{"query":"nice"}}
```

```json
{
  "count": 1,
  "source": "RNM / FranceAgriMer (Licence Ouverte)",
  "markets": [
    { "slug": "min-nice", "name": "MIN de Nice", "last_session": "2026-12-07", "first_session": "2026-05-11", "sessions": 26, "products_quoted": 234, "url": "https://hallesx.com/mercuriale/min-nice" }
  ]
}
```

---

### get_mercuriale

> **Latest price list (mercuriale) of one market**
>
> Every label quoted at the last session of one market: average, min, max and change since the previous session. Filter with query to keep it short.

```json
{
  "type": "object",
  "properties": {
    "market": { "type": "string", "description": "Market slug from list_markets, e.g. \"rungis\"." },
    "query": { "type": "string", "description": "Optional filter on the label, e.g. \"pomme\"." },
    "limit": { "type": "integer", "minimum": 1, "maximum": 200, "default": 60 }
  },
  "required": ["market"],
  "additionalProperties": false
}
```

- `query` est cherché dans le libellé, sans accents ni majuscules. Les lignes sont triées par libellé.
- Réponse : `market` (nom), `market_slug`, `session_date`, `labels_in_session` (libellés cotés à la séance), `matching` (libellés retenus par `query`), `returned`, `rows`, `source`, `url`, et `missing` si le marché n'a pas encore de séance publiée.
- Chaque ligne : `label`, `price_eur` (prix moyen tel que publié pour le libellé), `min_eur`, `max_eur` (`null` si non publiés), `change_pct_vs_previous_session` (évolution en % depuis la séance précédente où le libellé était coté, `null` sinon).

```json
{"name":"get_mercuriale","arguments":{"market":"min-nice","query":"poire","limit":3}}
```

```json
{
  "market": "MIN de Nice",
  "market_slug": "min-nice",
  "session_date": "2026-12-07",
  "labels_in_session": 111,
  "matching": 7,
  "returned": 3,
  "rows": [
    { "label": "POIRE Abate Fétel U.E. cat.I 75-85mm plateau 1rg", "price_eur": 3.45, "min_eur": 3.2, "max_eur": 3.8, "change_pct_vs_previous_session": -1.4 },
    { "label": "POIRE Doyenne du comice France cat.I 70-75mm plateau", "price_eur": 3.75, "min_eur": 3.5, "max_eur": 3.8, "change_pct_vs_previous_session": 0 },
    { "label": "POIRE Louise Bonne France cat.I 70-75mm plateau", "price_eur": 3.25, "min_eur": 3.2, "max_eur": 3.3, "change_pct_vs_previous_session": 0 }
  ],
  "source": "RNM / FranceAgriMer (Licence Ouverte)",
  "url": "https://hallesx.com/mercuriale/min-nice"
}
```

---

### search_producers

> **Search organic producers**
>
> Search the public Agence Bio register of certified organic producers by name, commune or product, by département, by production, and by who they sell to. Returns name, commune, productions and the HallesX page. No phone numbers or e-mail addresses are returned.

```json
{
  "type": "object",
  "properties": {
    "query": { "type": "string", "description": "Free text: producer name, commune or product, e.g. \"miel\", \"Aubagne\"." },
    "departement": { "type": "string", "description": "French département code, e.g. \"13\", \"2A\", \"974\"." },
    "production": { "type": "string", "description": "Production slug from list_productions (e.g. \"miel\", \"legumes\"). Requires departement." },
    "vente": {
      "type": "string",
      "enum": ["particuliers", "professionnels"],
      "description": "Keep producers who sell directly to consumers, or to professionals."
    },
    "limit": { "type": "integer", "minimum": 1, "maximum": 50, "default": 20 }
  },
  "additionalProperties": false
}
```

- Donnez au moins `query` ou `departement` (sinon `missing_parameter`). `production` exige `departement` et un slug donné par `list_productions`.
- Avec `production`, `query` est cherché sans tenir compte des accents dans le nom, la commune et les productions. Sans `production`, `query` est cherché dans le nom, le gérant, la commune et les productions, sans distinction de majuscules mais en tenant compte des accents.
- Réponse : `count` (total trouvé), `returned`, `departement` et `departement_name` (si un département est donné), `url`, `producers`, `source`, `note`.
- Chaque producteur : `name`, `commune`, `code_postal`, `departement`, `productions` (8 au plus), `vente_aux_particuliers`, `vente_aux_professionnels`, `site_web` (ou `null`), `bio_depuis` (année, ou `null`), `url`. Ni téléphone ni adresse électronique.

```json
{"name":"search_producers","arguments":{"query":"miel","departement":"26","vente":"professionnels","limit":2}}
```

Réponse (noms de personnes masqués dans cette documentation) :

```json
{
  "count": 13,
  "returned": 2,
  "departement": "26",
  "departement_name": "Drôme",
  "url": "https://hallesx.com/producteurs/annuaire/departement/26",
  "producers": [
    {
      "name": "…",
      "commune": "Barnave",
      "code_postal": "26310",
      "departement": "26",
      "productions": ["Ortie", "Autres fruits à pépins", "Prairie temporaire", "…"],
      "vente_aux_particuliers": false,
      "vente_aux_professionnels": true,
      "site_web": null,
      "bio_depuis": "2010",
      "url": "https://hallesx.com/producteurs/annuaire/…"
    },
    "…"
  ],
  "source": "Annuaire officiel de l'Agence Bio (data.gouv.fr)",
  "note": "Organic certification must be checked on the producer's current certificate. Being listed is not an endorsement."
}
```

---

### list_productions

> **Productions available in a département**
>
> The kinds of organic production found in one département (vegetables, fruit, honey, eggs, wine…) with the number of producers each. Returns the slugs accepted by search_producers.production.

```json
{
  "type": "object",
  "properties": {
    "departement": { "type": "string", "description": "French département code." }
  },
  "required": ["departement"],
  "additionalProperties": false
}
```

Réponse : `departement`, `departement_name`, `productions` (`slug`, `label`, `producers`, `url`), `source`.

```json
{"name":"list_productions","arguments":{"departement":"26"}}
```

```json
{
  "departement": "26",
  "departement_name": "Drôme",
  "productions": [
    { "slug": "plantes-aromatiques", "label": "plantes aromatiques et médicinales", "producers": 494, "url": "https://hallesx.com/producteurs/annuaire/departement/26/plantes-aromatiques" },
    { "slug": "legumes", "label": "légumes", "producers": 279, "url": "https://hallesx.com/producteurs/annuaire/departement/26/legumes" },
    { "slug": "noix", "label": "noix", "producers": 253, "url": "https://hallesx.com/producteurs/annuaire/departement/26/noix" },
    "…"
  ],
  "source": "Annuaire officiel de l'Agence Bio (data.gouv.fr)"
}
```

---

### get_egalim_suppliers

> **EGalim suppliers in a département**
>
> For a canteen looking for products that count under the EGalim law: the number of organic producers and of HVE-certified farms in a département, the HVE activities, the number of collective-catering buyers, and a sample of organic producers who sell to professionals and of HVE farms.

```json
{
  "type": "object",
  "properties": {
    "departement": { "type": "string", "description": "French département code." },
    "limit": { "type": "integer", "minimum": 1, "maximum": 40, "default": 15 }
  },
  "required": ["departement"],
  "additionalProperties": false
}
```

Réponse : `departement`, `departement_name`, `organic_producers`, `hve_farms`, `collective_catering_buyers`, `hve_activities` (10 au plus : `activity`, `farms`), `organic_producers_selling_to_professionals` (même forme que dans `search_producers`, `limit` au plus), `hve_farm_sample` (`name`, `commune`, `code_postal`, `activity`, `vente_directe` ; `limit` au plus), `rule`, `source`, `url`.

```json
{"name":"get_egalim_suppliers","arguments":{"departement":"26","limit":2}}
```

Réponse (noms de personnes masqués dans cette documentation) :

```json
{
  "departement": "26",
  "departement_name": "Drôme",
  "organic_producers": 1799,
  "hve_farms": 374,
  "collective_catering_buyers": 637,
  "hve_activities": [
    { "activity": "Viticulture", "farms": 236 },
    { "activity": "Grandes cultures : céréales, oléagineux,", "farms": 55 },
    { "activity": "Arboriculture", "farms": 45 },
    "…"
  ],
  "organic_producers_selling_to_professionals": [
    { "name": " Earl Ferme De Bessey", "commune": "Charmes Sur L'Herbasse", "code_postal": "26260", "departement": "26", "productions": ["Fèves de soja", "Blé tendre", "Truffes", "…"], "vente_aux_particuliers": false, "vente_aux_professionnels": true, "site_web": null, "bio_depuis": "2016", "url": "https://hallesx.com/producteurs/annuaire/92271196500017" },
    "…"
  ],
  "hve_farm_sample": [
    { "name": "…", "commune": "Bourg Les Valence", "code_postal": "26760", "activity": "Arboriculture", "vente_directe": true },
    "…"
  ],
  "rule": "Collective catering must serve at least 50 % sustainable and quality products by purchase value, of which at least 20 % organic. Which products count is set by law: see get_guide(\"produits-durables-egalim-liste\").",
  "source": "Agence Bio, registre des exploitations certifiées HVE, registre des acheteurs publics (data.gouv.fr)",
  "url": "https://hallesx.com/egalim/26"
}
```

---

### search_guides

> **Search the regulatory guides**
>
> Find HallesX guides on French food-sector obligations: EGalim law and the "ma cantine" declaration, public procurement thresholds, organic and HVE certification, traceability, labelling, hygiene plan, recalls, e-invoicing, payment terms, contracts, direct selling, reading wholesale price lists. Without a query, lists all guides.

```json
{
  "type": "object",
  "properties": {
    "query": { "type": "string", "description": "Words in French, e.g. \"télédéclaration\", \"seuil marché public\", \"HVE\"." },
    "category": { "type": "string", "enum": ["egalim", "achat-public", "certification", "tracabilite", "vente"] }
  },
  "additionalProperties": false
}
```

- Les mots de plus de deux lettres de `query` sont cherchés sans accents ni majuscules ; les guides sont classés par pertinence (un mot trouvé dans le titre ou le résumé compte plus qu'un mot trouvé dans le corps).
- Réponse : `count` (guides trouvés) et `guides` (20 au plus) : `slug`, `title`, `category`, `summary`, `audience`, `verified_on` (date de vérification), `url`.

```json
{"name":"search_guides","arguments":{"query":"seuil marché public"}}
```

```json
{
  "count": 12,
  "guides": [
    {
      "slug": "marche-public-alimentaire-seuils",
      "title": "Marchés publics alimentaires : quels seuils s'appliquent en 2026 ?",
      "category": "Achat public et approvisionnement",
      "summary": "Achats de denrées d'une cantine : dispense sous 60 000 € HT, MAPA, procédure formalisée dès 216 000 € HT, calcul par famille homogène, allotissement.",
      "audience": "Cantines scolaires, cuisines centrales, collectivités, hôpitaux, EHPAD publics, gestionnaires et acheteurs",
      "verified_on": "2026-12-11",
      "url": "https://hallesx.com/guides/marche-public-alimentaire-seuils"
    },
    "…"
  ]
}
```

---

### get_guide

> **Read one regulatory guide**
>
> The full text of one guide (slug from search_guides): direct answer, key facts, sections, FAQ, official sources and verification date. A summary of official texts, not legal advice.

```json
{
  "type": "object",
  "properties": {
    "slug": { "type": "string" }
  },
  "required": ["slug"],
  "additionalProperties": false
}
```

Réponse : `slug`, `title`, `category`, `audience`, `verified_on`, `answer` (réponse courte), `key_facts` (chiffres et dates clés), `sections` (`heading`, `text` en texte brut), `faq` (`q`, `a`), `sources` (`label`, `publisher`, `url`), `disclaimer`, `url`.

```json
{"name":"get_guide","arguments":{"slug":"produits-durables-egalim-liste"}}
```

```json
{
  "slug": "produits-durables-egalim-liste",
  "title": "Produits durables EGalim : la liste de ce qui compte dans les 50 %",
  "category": "Loi EGalim",
  "audience": "Acheteurs de restauration collective, cuisines centrales, collectivités, fournisseurs des cantines",
  "verified_on": "2026-12-11",
  "answer": "Comptent dans les 50 % EGalim : les produits bio ou en conversion, Label Rouge, AOP, IGP, STG, HVE, …",
  "key_facts": ["La liste des produits pris en compte est fixée par le I de l'article L. 230-5-1 du code rural et de la pêche maritime.", "…"],
  "sections": [{ "heading": "Quels produits comptent dans les 50 % ?", "text": "La liste est fermée. …" }, "…"],
  "faq": [{ "q": "Les produits locaux comptent-ils dans les 50 % EGalim ?", "a": "Non. …" }, "…"],
  "sources": [
    { "label": "Comprendre mes obligations : catégories EGalim et origine des produits", "publisher": "ma cantine (ministère de l'Agriculture)", "url": "https://documentation.ma-cantine.agriculture.gouv.fr/fr/article/comprendre-mes-obligations-categories-egalim-et-origine-des-produits-w3xg0f/" },
    "…"
  ],
  "disclaimer": "Summary of the texts in force on the verification date. Not legal advice: the cited official source prevails.",
  "url": "https://hallesx.com/guides/produits-durables-egalim-liste"
}
```

---

### get_offers

> **HallesX offers and prices**
>
> What HallesX sells to producers, to buyers (canteens, restaurants, shops) and the Pack Connecté (website, management software, AI-assistant connection, e-invoicing): plans, prices excl. VAT, and which tools are available today or on request.

```json
{
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

Réponse : `currency` (`EUR`), `prices` (`excluding VAT`), `ordering` (pas de paiement en ligne : le visiteur demande à être rappelé), `offers` : `slug`, `audience`, `title`, `summary`, `plans` (`name`, `price`, `note`, `features`), `tools` (`name`, `description`, `status` : `available` ou `on_request`), `url`.

```json
{"name":"get_offers","arguments":{}}
```

```json
{
  "currency": "EUR",
  "prices": "excluding VAT",
  "ordering": "No online payment: the visitor asks to be called back from the offer page.",
  "offers": [
    {
      "slug": "producteurs",
      "audience": "Producteurs et vendeurs",
      "title": "Vendez mieux, avec moins de paperasse",
      "summary": "Pour les producteurs : votre fiche dans l'annuaire, les demandes des cantines et des pros, le stock, les certificats et les factures au même endroit. Gratuit pour démarrer.",
      "plans": [{ "name": "Gratuit", "price": "0 €", "note": "Sans carte bancaire, sans engagement.", "features": ["Fiche revendiquée et corrigée", "Cours de gros du jour", "…"] }, "…"],
      "tools": [{ "name": "Cours de gros du jour", "description": "Par produit et par marché, source officielle.", "status": "available" }, "…"],
      "url": "https://hallesx.com/offres/producteurs"
    },
    "…"
  ]
}
```

## Ajouter le serveur à un assistant

**Claude Code** :

```sh
claude mcp add --transport http hallesx https://hallesx.com/api/mcp
```

**Claude Desktop et claude.ai** : réglages, rubrique **Connecteurs**, **Ajouter un connecteur personnalisé**, adresse `https://hallesx.com/api/mcp`. Aucune clé n'est demandée.

**Autre client** acceptant un serveur MCP distant par HTTP (format du fichier `.mcp.json` de Claude Code ; le nom des clés peut varier selon le client) :

```json
{
  "mcpServers": {
    "hallesx": {
      "type": "http",
      "url": "https://hallesx.com/api/mcp"
    }
  }
}
```

Un client qui ne connaît que l'ancien transport « HTTP+SSE » ne peut pas se connecter à ce serveur.

Un client minimal en Node.js, sans dépendance : [examples/node/mcp-client.mjs](../examples/node/mcp-client.mjs).
