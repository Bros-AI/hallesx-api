# hallesx-api

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-bros-ai-hallesx-api-b8a94f99/badge.svg)](https://www.tensorblock.co/mcp/servers/github-bros-ai-hallesx-api-b8a94f99)

Documentation et exemples pour les deux services de données publics de [HallesX](https://hallesx.com) :

- l'**API REST** `https://hallesx.com/api/v1`, en lecture seule (requêtes `GET`, réponses JSON) ;
- le **serveur MCP** `https://hallesx.com/api/mcp`, en lecture seule, pour les assistants IA (Model Context Protocol).

Les deux sont gratuits et ne demandent ni compte ni clé. Ce dépôt ne contient que de la documentation et des exemples ; le code du site n'y figure pas.

- [docs/api-v1.md](docs/api-v1.md) : chaque endpoint REST, ses paramètres, ses champs et ses erreurs.
- [docs/mcp.md](docs/mcp.md) : le transport, les 10 outils, leurs schémas d'entrée et des exemples d'appels.
- [examples/](examples/) : scripts Node.js et Python sans dépendance.
- [packages/hallesx-mcp](packages/hallesx-mcp) : le paquet npm [`hallesx-mcp`](https://www.npmjs.com/package/hallesx-mcp), une passerelle locale (stdio) vers le serveur MCP pour les assistants qui ne lancent que des programmes locaux : `npx -y hallesx-mcp`.
- Le serveur est inscrit au registre MCP officiel sous le nom `io.github.Bros-AI/hallesx`.
- [skills/hallesx/SKILL.md](skills/hallesx/SKILL.md) : compétence d'agent, qui dit à un agent de code quand et comment appeler HallesX.

Fichiers lisibles par les machines, servis par le site et produits à partir des mêmes définitions que les services :

- `https://hallesx.com/openapi.json` : description OpenAPI 3.1 de l'API REST ;
- `https://hallesx.com/llms-full.txt` : notice complète pour assistants (connexion, outils, endpoints, limites) ;
- `https://hallesx.com/llms.txt` : plan du site pour assistants ;
- `https://hallesx.com/.well-known/ai-plugin.json` : manifeste à l'ancien format, pour les catalogues d'outils qui le lisent encore.

Les exemples de réponses de ce dépôt ont été relevés le 11 décembre 2026 ; les prix changent à chaque séance.

## Installer dans un assistant

| Assistant | Comment |
|---|---|
| Claude (claude.ai, Claude Desktop) | Réglages, Connecteurs, « Ajouter un connecteur personnalisé », adresse `https://hallesx.com/api/mcp` |
| Claude Code | `claude mcp add --transport http hallesx https://hallesx.com/api/mcp`, ou le plugin (serveur et compétence) : `claude plugin marketplace add Bros-AI/hallesx-api` puis `claude plugin install hallesx@hallesx-marketplace` |
| Gemini CLI | `gemini extensions install https://github.com/Bros-AI/hallesx-api` |
| Kiro | [![Add to Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=hallesx&config=%7B%22url%22%3A%22https%3A%2F%2Fhallesx.com%2Fapi%2Fmcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D) |
| ChatGPT et Codex | le paquet du plugin est dans [chatgpt/](chatgpt/) ; il reprend le serveur distant et la compétence |
| Client qui ne lance que des programmes locaux | `npx -y hallesx-mcp` |
| Tout client MCP distant | `https://hallesx.com/api/mcp` (Streamable HTTP, sans clé) |

## HallesX en bref

HallesX publie en français les prix de gros des produits frais en France (fruits, légumes, marée, viandes) et un annuaire des producteurs.

- **Prix officiels** : ils proviennent du Réseau des nouvelles des marchés (RNM) de FranceAgriMer. Une cotation est un prix observé pour un libellé précis (variété, origine, catégorie, calibre, emballage), sur un marché et à une date de séance. Ce n'est pas un tarif.
- **Prix indicatifs** : lorsqu'aucune série officielle ne correspond à un produit du catalogue HallesX, le prix est signalé comme tel (`"indicatif"` dans l'API REST, `"sans_cotation"` dans le serveur MCP) et vaut `null`. Ce n'est pas une cotation.
- **Annuaire** : les opérateurs bio viennent du registre public de l'Agence Bio (data.gouv.fr). Le serveur MCP s'appuie aussi sur le registre des exploitations certifiées HVE et sur le registre des acheteurs de la restauration collective (data.gouv.fr).
- **Marchés de gros** : HallesX n'est pas partenaire des marchés d'intérêt national (MIN). Il réutilise les mercuriales officielles publiées pour ces marchés.
- Le site affiche aussi des contenus de démonstration (fermes fictives, stocks, offres). Ces services ne les servent pas.
- **Données personnelles** : ni l'API REST ni le serveur MCP ne renvoient le téléphone, le nom du gérant, l'adresse ou la position GPS d'un producteur. Beaucoup de fiches concernent des exploitants individuels : si vous réutilisez ces données, le RGPD s'applique.

## Deux services

| | API REST | Serveur MCP |
|---|---|---|
| Adresse | `https://hallesx.com/api/v1/…` | `https://hallesx.com/api/mcp` |
| Protocole | HTTP `GET`, JSON | JSON-RPC 2.0 par `POST`, transport « Streamable HTTP » sans session |
| Contenu | cours des produits, relevés par marché, mercuriales, marchés suivis, annuaire bio, marchés de gros, graphe | prix officiels, mercuriales, producteurs bio, fournisseurs EGalim, guides réglementaires, offres HallesX |
| Produit sans série officielle | `price_status: "indicatif"`, `price: null` | `price_status: "sans_cotation"`, `price_eur: null` |
| Compte, clé | aucun | aucun |
| CORS | `Access-Control-Allow-Origin: *` | `Access-Control-Allow-Origin: *` |

## Démarrage rapide

Les commandes ci-dessous sont écrites pour un shell POSIX (bash, zsh, Git Bash). Les sorties sont réelles, raccourcies (`…`) et remises en forme.

### API REST

Le cours d'un produit, sa série de référence et ses relevés officiels par marché :

```sh
curl -s https://hallesx.com/api/v1/products/poireau
```

```json
{
  "product": { "slug": "poireau", "symbol": "POR", "name": "Poireau", "category": "legumes", "unit": "kg", "seasons": ["automne", "hiver"] },
  "price_status": "officiel",
  "session_date": "10/12/2026",
  "reference": { "market": "MIN d'Avignon-Cavaillon", "label": "POIREAU France cat.I" },
  "quote": { "slug": "poireau", "price": 1.65, "change24h": -5.7, "change7d": -23.3, "change30d": 50, "high30": 2.45, "low30": 1.1, "history": [1.7, 1.6, 1.55, "…"], "spark": [1.1, 1.2, 1.2, "…"] },
  "markets": [
    { "market": "Cadran de Barfleur : légumes", "market_slug": "cadran-de-barfleur-legumes", "label": "POIREAU Manche cat.I colis 10kg", "session_date": "2026-12-04", "price": 0.97 },
    { "market": "MIN de Rungis", "market_slug": "rungis", "label": "POIREAU France cat.I", "session_date": "2026-12-11", "price": 1.7 },
    "…"
  ],
  "candles": {
    "source": "rnm",
    "marketName": "MIN d'Avignon-Cavaillon",
    "label": "POIREAU France cat.I",
    "candles": [
      { "t": "2018-01-04", "o": 1.29, "h": 1.37, "l": 1.2, "c": 1.29 },
      "…",
      { "t": "2026-12-10", "o": 1.75, "h": 1.8, "l": 1.59, "c": 1.65 }
    ]
  }
}
```

La dernière séance complète d'un marché :

```sh
curl -s https://hallesx.com/api/v1/mercuriale/min-nice
```

```json
{
  "market": "min-nice",
  "session": [
    { "label": "AIL violet sec Espagne cat.I 70-90mm sac 5kg", "price": 5.4, "min": 5, "max": 6, "delta": 0 },
    { "label": "ANANAS Victoria Import cat.I B(1100-1500g) avion", "price": 6.2, "min": 5.8, "max": 6.5, "delta": 3.3 },
    "…"
  ]
}
```

La liste des endpoints : `curl -s https://hallesx.com/api/v1`. Le détail est dans [docs/api-v1.md](docs/api-v1.md).

### Serveur MCP

Le serveur ne garde pas de session : un appel d'outil peut être envoyé seul, en un `POST`.

```sh
curl -s https://hallesx.com/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_products","arguments":{"query":"tomate","limit":2}}}'
```

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [{ "type": "text", "text": "{\"count\":5,\"returned\":2,…}" }],
    "structuredContent": {
      "count": 5,
      "returned": 2,
      "unit_note": "price_eur is per unit (kg unless unit says otherwise), excl. VAT, wholesale stage.",
      "source": "RNM / FranceAgriMer (Licence Ouverte)",
      "products": [
        {
          "slug": "tomate-grappe",
          "name": "Tomate grappe",
          "category": "Légumes",
          "unit": "kg",
          "price_eur": 2.5,
          "price_status": "officiel",
          "session_date": "2026-12-10",
          "reference_market": "MIN d'Avignon-Cavaillon",
          "reference_label": "TOMATE ronde France grappe cat.I",
          "url": "https://hallesx.com/produit/tomate-grappe"
        },
        "…"
      ]
    },
    "isError": false
  }
}
```

La séquence complète d'un client (`initialize`, `tools/list`, `tools/call`) est décrite dans [docs/mcp.md](docs/mcp.md) et programmée dans [examples/node/mcp-client.mjs](examples/node/mcp-client.mjs).

## Ajouter le serveur MCP à votre assistant IA

Le serveur parle le transport MCP « Streamable HTTP » : un message JSON-RPC (ou un lot) par requête `POST`, une réponse `application/json`. Il n'ouvre pas de flux serveur vers client (`GET` renvoie 405) et ne propose pas l'ancien transport « HTTP+SSE ». Aucune authentification n'est demandée.

### Claude Code

```sh
claude mcp add --transport http hallesx https://hallesx.com/api/mcp
```

### Claude Desktop et claude.ai

Ouvrez les réglages, rubrique **Connecteurs**, puis **Ajouter un connecteur personnalisé**. Indiquez un nom (par exemple « HallesX ») et l'adresse `https://hallesx.com/api/mcp`. Aucune clé ni mot de passe n'est demandé.

### Autres clients : configuration JSON

Pour un client qui accepte un serveur MCP distant par HTTP, la configuration tient en une adresse. Voici le format du fichier `.mcp.json` de Claude Code ; le nom des clés peut varier d'un client à l'autre :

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

## Limites d'usage

- **Serveur MCP** : 120 requêtes HTTP par minute et par adresse IP. Au-delà, le serveur répond HTTP 429 avec l'en-tête `Retry-After: 60` et l'erreur JSON-RPC `-32000` (« Rate limit: 120 calls a minute. Wait a minute, then go on. »). Un corps de requête est limité à 100 000 caractères (HTTP 413) et un lot à 20 messages.
- **API REST** : le code de l'API n'applique pas de quota chiffré à ce jour. Merci d'en faire un usage raisonnable : mettez vos résultats en cache, préférez un appel à `/api/v1/products` (tout le catalogue) à une boucle sur `/api/v1/products/{slug}`, et espacez vos appels. Les prix ne changent qu'à la publication de nouvelles séances ; la date de séance accompagne chaque prix.

## Ce qu'est un prix sur HallesX

- Chaque produit du catalogue HallesX est rattaché, quand c'est possible, à **une série officielle de référence** du RNM : un marché et un libellé exact (`reference` dans l'API REST, `reference_market` et `reference_label` dans le serveur MCP). Le prix du produit est le dernier prix moyen de cette série. Le rattachement est fait automatiquement par HallesX : lisez le libellé avant de citer le prix.
- **Statut du prix** :
  - `officiel` : la dernière séance de la série de référence date de moins de 21 jours ;
  - `ancien` : le dernier relevé officiel est plus ancien (produit hors saison, relevé interrompu) ; le prix est le dernier connu, à citer avec sa date ;
  - `indicatif` (REST) / `sans_cotation` (MCP) : aucune série officielle. Les deux services renvoient un prix `null`.
- Les relevés **par marché** donnent, pour chaque marché, le libellé le plus proche du produit. Ces libellés diffèrent souvent (variété, origine, catégorie, calibre, emballage) : comparez ce qui est comparable avant de faire une moyenne.
- Selon le serveur MCP, les prix sont exprimés par unité (le kg sauf mention contraire), hors TVA, au stade de gros.

## Sources, licence et attribution

- **Ce dépôt** : la documentation et le code des exemples sont sous licence MIT (voir [LICENSE](LICENSE)).
- **Les données servies par hallesx.com ne sont pas couvertes par cette licence.** HallesX ne publie pas de conditions d'utilisation propres à ces services : voir les conditions sur hallesx.com. Les sources indiquées par le site sont :
  - cotations : RNM / FranceAgriMer, que le site présente sous Licence Ouverte (Etalab) ; citez la source, le marché et la date de séance ;
  - annuaire bio : « Annuaire officiel de l'Agence Bio (data.gouv.fr) » ;
  - registre HVE et registre des acheteurs publics (data.gouv.fr), dans l'outil MCP `get_egalim_suppliers` ;
  - OpenStreetMap (ODbL), pour les marchés locaux présents dans `/api/v1/graph`.
- Chaque résultat du serveur MCP porte un champ `url` vers la page correspondante de hallesx.com : citez-la lorsque vous reprenez un chiffre.
- Les guides réglementaires (outils `search_guides` et `get_guide`) résument des textes officiels, avec leurs sources et une date de vérification. Ce ne sont pas des conseils juridiques.

## Versions et stabilité

- L'API REST est versionnée dans son chemin : `/api/v1`.
- Le serveur MCP s'annonce en version `1.0.0` (`serverInfo.version`). Il accepte les versions de protocole `2025-06-18`, `2025-03-26` et `2024-11-05` ; une version inconnue reçoit `2025-06-18`. La liste des outils est fixe (`listChanged: false`).
- HallesX ne publie pas de politique de dépréciation. Les champs décrits ici sont ceux observés le 11 décembre 2026 : vérifiez-les dans vos tests.

## Limites connues

Constatées le 11 décembre 2026 :

- Les dates n'ont pas toutes le même format : `JJ/MM/AAAA` pour `session_date` dans `/api/v1/products` et `/api/v1/products/{slug}`, `AAAA-MM-JJ` ailleurs (et dans tout le serveur MCP).
- Dans `quote`, `change24h`, `change7d` et `change30d` comparent des points de la série (1, 7 et 30 séances en arrière), pas des jours de calendrier.

Le détail est dans [docs/api-v1.md](docs/api-v1.md).

## Exemples

Node.js 18 ou plus (pour `fetch`), Python 3.8 ou plus ; aucune dépendance à installer.

```sh
node examples/node/rest.mjs tomate             # /products, /products/{slug}, /halles
python examples/python/rest.py poireau rungis  # /markets, /products/{slug}, /mercuriale/{slug}
node examples/node/mcp-client.mjs poireau      # initialize, tools/list, tools/call search_products
```

Sortie de `node examples/node/mcp-client.mjs poireau` le 11 décembre 2026 :

```
Serveur : HallesX 1.0.0, protocole 2025-06-18
Outils (10) : search_products, get_product_prices, list_markets, get_mercuriale, search_producers, list_productions, get_egalim_suppliers, search_guides, get_guide, get_offers

search_products « poireau » : 1 sur 1

Produit  Prix (€)  Unité  Statut    Séance      Marché de référence
-------  --------  -----  --------  ----------  -----------------------
Poireau  1.65      kg     officiel  2026-12-10  MIN d'Avignon-Cavaillon

price_eur is per unit (kg unless unit says otherwise), excl. VAT, wholesale stage.
Source : RNM / FranceAgriMer (Licence Ouverte)
```

Extrait de `python examples/python/rest.py poireau rungis` :

```
MIN de Rungis : 645 séances de 2018-01-04 à 2026-12-11, 1157 libellés relevés

Poireau : 1.65 € / kg (officiel, séance du 10/12/2026)
Série de référence : POIREAU France cat.I, MIN d'Avignon-Cavaillon
…
Mercuriale MIN de Rungis du 2026-12-11 : 1 libellé(s) POIREAU sur 260

Libellé RNM            Moyen     Min     Max    Var.
--------------------  ------  ------  ------  ------
POIREAU France cat.I  1.70 €  1.50 €  1.80 €  +0.0 %
```

## Contact

Pour une question, une erreur dans cette documentation ou un comportement inattendu de l'API, ouvrez une issue sur ce dépôt.

---

## English summary

This repository documents the two public, read-only data services of [HallesX](https://hallesx.com), a French site about wholesale prices of fresh produce and a directory of organic producers. Content and field values are in French.

- **REST API**, `https://hallesx.com/api/v1`: `GET` only, JSON, no key, open CORS. Endpoints: `/products`, `/products/{slug}`, `/markets`, `/mercuriale/{marketSlug}`, `/producers` (no phone number, manager name, address or GPS position), `/halles`, `/graph`, `/index` (price index, also at `/ipl`), `/outlook` (seasonal estimate). OpenAPI 3.1 description: `https://hallesx.com/openapi.json`. See [docs/api-v1.md](docs/api-v1.md).
- **MCP server**, `https://hallesx.com/api/mcp`: Streamable HTTP transport, stateless, JSON-RPC 2.0 by `POST` (single message or batch of up to 20), JSON responses only, no SSE stream, no authentication. Ten read-only tools: `search_products`, `get_product_prices`, `list_markets`, `get_mercuriale`, `search_producers`, `list_productions`, `get_egalim_suppliers`, `search_guides`, `get_guide`, `get_offers`. Add it to Claude Code with `claude mcp add --transport http hallesx https://hallesx.com/api/mcp`. See [docs/mcp.md](docs/mcp.md).
- **Prices**: official quotes come from the RNM (Réseau des nouvelles des marchés, FranceAgriMer). A quote is an observed price for an exact label on one market and session date, not a tariff. `price_status` is `officiel` (session less than 21 days old), `ancien` (older official session) or, when no official series matches, `indicatif` in the REST API and `sans_cotation` in the MCP server, both with a `null` price. HallesX is not a partner of the wholesale markets (MIN).
- **Limits**: the MCP server allows 120 HTTP requests per minute per IP address (HTTP 429 with `Retry-After: 60` beyond that). The REST API applies the same limit (HTTP 429, body `{"error":"rate_limited","retry_after_seconds":60}`); please cache results.
- **Licence**: the documentation and examples in this repository are MIT-licensed. The data served by hallesx.com is not covered by that licence; HallesX publishes no specific terms for these services (see hallesx.com). The site cites RNM / FranceAgriMer (Licence Ouverte), the Agence Bio register (data.gouv.fr), the HVE and public-buyer registers (data.gouv.fr) and OpenStreetMap (ODbL).
- **Versioning**: REST is versioned in the path (`/api/v1`); the MCP server reports version `1.0.0` and accepts protocol versions `2025-06-18`, `2025-03-26` and `2024-11-05`. No deprecation policy is published.
- **Agents**: an agent skill is in [skills/hallesx/SKILL.md](skills/hallesx/SKILL.md); everything an assistant needs is in `https://hallesx.com/llms-full.txt`.
- **Examples**: `examples/node/rest.mjs`, `examples/python/rest.py`, `examples/node/mcp-client.mjs` (no dependencies).
- **Support**: open an [issue](https://github.com/Bros-AI/hallesx-api/issues) on this repository, or write to contact@hallesx.com.
- **Privacy policy**: https://hallesx.com/confidentialite. The services need no account; legal notice at https://hallesx.com/mentions-legales.
