# API REST HallesX v1

Adresse de base : `https://hallesx.com/api/v1`

- Méthode : `GET` uniquement (plus `OPTIONS` pour le pré-vol CORS).
- Réponses : JSON encodé en UTF-8. Textes et libellés en français.
- Aucune clé, aucun compte. En-tête `Access-Control-Allow-Origin: *` : l'API peut être appelée depuis un navigateur.
- Une adresse terminée par `/` est redirigée (HTTP 308) vers la même adresse sans `/` final.
- Les exemples ont été relevés le 11 décembre 2026 et sont raccourcis (`…`).

## Sommaire

| Méthode et chemin | Contenu |
|---|---|
| [`GET /api/v1`](#get-apiv1) | liste des endpoints et des sources |
| [`GET /api/v1/index`](#get-apiv1index) | indice IPL (aussi à `/api/v1/ipl`) |
| [`GET /api/v1/products`](#get-apiv1products) | catalogue HallesX et cours de chaque produit |
| [`GET /api/v1/products/{slug}`](#get-apiv1productsslug) | fiche d'un produit, série de référence, relevés par marché, historique |
| [`GET /api/v1/markets`](#get-apiv1markets) | marchés et séries RNM suivis |
| [`GET /api/v1/mercuriale/{marketSlug}`](#get-apiv1mercurialemarketslug) | dernière séance complète d'un marché |
| [`GET /api/v1/producers`](#get-apiv1producers) | annuaire des opérateurs bio (Agence Bio) |
| [`GET /api/v1/halles`](#get-apiv1halles) | marchés de gros suivis et mercuriale rattachée |
| [`GET /api/v1/graph`](#get-apiv1graph) | graphe des relations entre produits, marchés, départements… |

## Ce qu'est un prix

Lisez cette section avant d'utiliser les champs `price`.

**Cotation officielle.** Les prix officiels viennent du Réseau des nouvelles des marchés (RNM) de FranceAgriMer. Une cotation est le prix moyen observé pour un **libellé** précis (espèce, variété, origine, catégorie, calibre, emballage), sur un **marché**, à une **date de séance**, avec souvent un prix minimum et maximum. C'est un prix de gros observé, pas un tarif.

**Série de référence d'un produit.** HallesX tient un catalogue de produits (`/products`). Chaque produit est rattaché automatiquement, quand c'est possible, à une série officielle : un marché et un libellé (`reference`). Le prix du produit (`price`, `quote.price`) est le dernier prix moyen de cette série. Quand le libellé officiel porte sur un lot (« (les 10 bottes) »), HallesX ramène le prix à l'unité du produit. Le rattachement étant automatique, lisez `reference.label` avant de citer un prix.

**Statut du prix (`price_status`).**

| Valeur | Sens |
|---|---|
| `officiel` | la dernière séance de la série de référence date de moins de 21 jours |
| `ancien` | la série existe mais son dernier relevé est plus ancien (produit hors saison, relevé interrompu) : le prix est le dernier connu, à citer avec sa date (`session_date`) |
| `indicatif` | aucune série officielle ne correspond au produit : `price`, `quote` et `candles` sont des valeurs calculées par HallesX, sans relevé. Ce ne sont pas des cotations ; ne les présentez pas comme des prix de marché |

**Relevés par marché (`markets` de `/products/{slug}`).** Pour chaque marché français de gros qui a coté le produit dans les 21 derniers jours, HallesX donne le libellé qu'il juge le plus proche du produit. Ce libellé peut porter une autre origine, une autre catégorie, un autre calibre ou un autre emballage que la série de référence : lisez `label` et comparez ce qui est comparable.

**Unités.** `unit` est l'unité du produit dans le catalogue HallesX (`kg`, `botte`, `barquette`, `pièce`), et tous les prix d'un produit sont dans cette unité. Le RNM cote au kilo sauf mention contraire dans le libellé : « (la pièce) », « (la botte) », « (la barq. 125g) ». Un libellé qui cite seulement l'emballage (« barq.250g ») est coté au kilo. HallesX ne rattache à un produit vendu à la barquette que des libellés cotés à la barquette, et à un produit vendu au kilo que des libellés cotés au kilo.

**Dates.** `session_date` est au format `JJ/MM/AAAA` dans `/products` et `/products/{slug}` (au premier niveau) ; toutes les autres dates sont au format `AAAA-MM-JJ`.

---

## GET /api/v1

Liste des endpoints.

```sh
curl -s https://hallesx.com/api/v1
```

```json
{
  "name": "HallesX API v1",
  "docs": "https://github.com/Bros-AI/hallesx-api",
  "endpoints": [
    "/api/v1/index", "/api/v1/ipl", "/api/v1/products", "/api/v1/products/{slug}",
    "/api/v1/markets", "/api/v1/mercuriale/{marketSlug}",
    "/api/v1/producers?q=&dept=&role=prod|imp&filiere=fl|all", "/api/v1/halles",
    "/api/v1/graph", "/api/v1/graph?q=tomate", "/api/v1/graph?node=product:tomate-coeur-de-boeuf"
  ],
  "sources": "RNM/FranceAgriMer, Agence Bio (data.gouv.fr), OpenStreetMap"
}
```

| Champ | Type | Sens |
|---|---|---|
| `name` | string | nom de l'API |
| `docs` | string | adresse de cette documentation |
| `endpoints` | string[] | chemins disponibles |
| `sources` | string | sources des données |

## GET /api/v1/index

L'**IPL** (« Indice Primeur Local ») : la moyenne, à poids égaux, des produits rattachés à une série officielle, chaque produit étant ramené à 100 au premier point de son historique de 90 points. La même réponse est servie à `GET /api/v1/ipl`.

```sh
curl -s https://hallesx.com/api/v1/index
```

```json
{ "value": 105.57, "change24h": -0.3, "history": [100, 100.75, "…", 105.57] }
```

| Champ | Type | Sens |
|---|---|---|
| `value` | number | dernière valeur de l'indice (base 100) |
| `change24h` | number | évolution en % depuis le point précédent |
| `history` | number[] | 90 valeurs, de la plus ancienne à la plus récente |

## GET /api/v1/products

Tout le catalogue HallesX (159 produits le 11 décembre 2026), dans l'ordre du catalogue, avec le cours de chaque produit. Pas de paramètre ni de pagination : filtrez de votre côté.

```sh
curl -s https://hallesx.com/api/v1/products
```

```json
[
  { "slug": "tomate-grappe", "symbol": "TOM", "name": "Tomate grappe", "category": "legumes", "unit": "kg", "grade": "Catégorie I",
    "price": 2.5, "change24h": -7.4, "change7d": -7.4, "price_status": "officiel", "session_date": "10/12/2026" },
  { "slug": "tomate-coeur-de-boeuf", "symbol": "TCB", "name": "Tomate Cœur de Bœuf", "category": "legumes", "unit": "kg", "grade": "Extra",
    "price": 1.8, "change24h": -25, "change7d": -59.1, "price_status": "ancien", "session_date": "29/10/2026" },
  { "slug": "shiitake-frais", "symbol": "SHI", "name": "Shiitaké frais", "category": "champignons", "unit": "kg", "grade": "Extra",
    "price": 14.84, "change24h": 1, "change7d": -5.2, "price_status": "indicatif", "session_date": null },
  "…"
]
```

| Champ | Type | Sens |
|---|---|---|
| `slug` | string | identifiant du produit, à passer à `/products/{slug}` |
| `symbol` | string | code court attribué par HallesX |
| `name` | string | nom du produit |
| `category` | string | `legumes`, `fruits`, `herbes`, `champignons`, `baies`, `agrumes`, `salades`, `tubercules`, `maree` ou `viandes` |
| `unit` | string | `kg`, `botte`, `barquette` ou `pièce` |
| `grade` | string | catégorie de qualité retenue pour la fiche HallesX : `Extra` ou `Catégorie I` (elle peut différer de la catégorie du libellé de référence) |
| `price` | number | cours du produit en euros (voir [Ce qu'est un prix](#ce-quest-un-prix)) |
| `change24h` | number | évolution en % par rapport au point précédent de la série (la séance précédente, pas forcément la veille) |
| `change7d` | number | évolution en % par rapport au 7e point précédent de la série |
| `price_status` | string | `officiel`, `ancien` ou `indicatif` |
| `session_date` | string \| null | date de la dernière séance de la série de référence, `JJ/MM/AAAA` ; `null` si `indicatif` |

## GET /api/v1/products/{slug}

La fiche d'un produit : statut du prix, série de référence, cours et historique, relevés officiels par marché.

| Paramètre | Où | Sens |
|---|---|---|
| `slug` | chemin | `slug` d'un produit de `/products`, par exemple `poireau` |

```sh
curl -s https://hallesx.com/api/v1/products/poireau
```

```json
{
  "product": { "slug": "poireau", "symbol": "POR", "name": "Poireau", "category": "legumes", "unit": "kg", "seasons": ["automne", "hiver"] },
  "price_status": "officiel",
  "session_date": "10/12/2026",
  "reference": { "market": "MIN d'Avignon-Cavaillon", "label": "POIREAU France cat.I" },
  "quote": {
    "slug": "poireau", "price": 1.65, "change24h": -5.7, "change7d": -23.3, "change30d": 50, "high30": 2.45, "low30": 1.1,
    "history": [1.7, 1.6, 1.55, "…", 1.75, 1.65],
    "spark": [1.1, 1.2, 1.2, "…", 1.75, 1.65]
  },
  "markets": [
    { "market": "Cadran de Barfleur : légumes", "market_slug": "cadran-de-barfleur-legumes", "label": "POIREAU Manche cat.I colis 10kg", "session_date": "2026-12-04", "price": 0.97 },
    "…",
    { "market": "MIN de Nantes", "market_slug": "min-nantes", "label": "POIREAU France cat.I colis 10kg", "session_date": "2026-12-11", "price": 1.6 },
    { "market": "MIN de Rungis", "market_slug": "rungis", "label": "POIREAU France cat.I", "session_date": "2026-12-11", "price": 1.7 },
    { "market": "MIN de Marseille (les Arnavaux)", "market_slug": "min-marseille", "label": "POIREAU Belgique cat.I", "session_date": "2026-12-10", "price": 1.8 },
    "…"
  ],
  "candles": {
    "source": "rnm",
    "marketName": "MIN d'Avignon-Cavaillon",
    "label": "POIREAU France cat.I",
    "candles": [
      { "t": "2018-01-04", "o": 1.29, "h": 1.37, "l": 1.2, "c": 1.29 },
      { "t": "2018-01-11", "o": 1.29, "h": 1.58, "l": 1.29, "c": 1.4 },
      "…",
      { "t": "2026-12-10", "o": 1.75, "h": 1.8, "l": 1.59, "c": 1.65 }
    ]
  }
}
```

**Premier niveau**

| Champ | Type | Sens |
|---|---|---|
| `product.slug`, `product.symbol`, `product.name`, `product.category`, `product.unit` | string | comme dans `/products` |
| `product.seasons` | string[] | saisons du produit : `printemps`, `ete`, `automne`, `hiver` |
| `price_status` | string | `officiel`, `ancien` ou `indicatif` |
| `session_date` | string \| null | dernière séance de la série de référence, `JJ/MM/AAAA` ; `null` si `indicatif` |
| `reference` | object \| null | série de référence : `market` (nom du marché) et `label` (libellé RNM exact) ; `null` si `indicatif` |
| `quote` | object | cours et historique, voir ci-dessous |
| `markets` | object[] | relevés officiels par marché, voir ci-dessous ; peut être vide |
| `candles` | object | historique complet de la série, voir ci-dessous |

**`quote`**

| Champ | Type | Sens |
|---|---|---|
| `slug` | string | slug du produit |
| `price` | number | cours du produit (dernier point de `history`) |
| `change24h` | number | évolution en % par rapport au point précédent (séance précédente) |
| `change7d` | number | évolution en % par rapport au 7e point précédent |
| `change30d` | number | évolution en % par rapport au 30e point précédent |
| `high30`, `low30` | number | plus haut et plus bas des 30 derniers points |
| `history` | number[] | 90 points, du plus ancien au plus récent. Pour une série officielle : les 90 derniers prix moyens de séance (si la série en compte moins, le premier est répété au début). Pour un produit `indicatif` : série calculée par HallesX |
| `spark` | number[] | les 30 derniers points de `history` |

Les points de `history` sont des séances, pas des jours : selon le marché et la période, deux points peuvent être séparés d'un jour ou d'une semaine.

**`markets[]`** : un relevé par marché français de gros ayant coté le produit dans les 21 derniers jours, du moins cher au plus cher. Les relevés de détail (grandes surfaces) et les marchés étrangers n'y figurent pas.

| Champ | Type | Sens |
|---|---|---|
| `market` | string | nom du marché |
| `market_slug` | string | slug du marché, utilisable avec `/mercuriale/{marketSlug}` |
| `label` | string | libellé RNM exact relevé sur ce marché |
| `session_date` | string | date de la séance, `AAAA-MM-JJ` |
| `price` | number | prix moyen de la séance, en euros, ramené à l'unité du produit si le libellé porte sur un lot |

**`candles`**

| Champ | Type | Sens |
|---|---|---|
| `source` | string | `rnm` : série officielle ; `sim` : produit `indicatif`, historique calculé par HallesX |
| `marketName` | string | marché de la série (absent si `sim`) |
| `label` | string | libellé de la série (absent si `sim`) |
| `candles` | object[] | un point par séance, du plus ancien au plus récent, depuis le premier relevé conservé (2018 pour les séries les plus longues) |
| `candles[].t` | string | date de séance `AAAA-MM-JJ` ; pour `sim`, position relative `J-58` … `J-0` |
| `candles[].c` | number | prix moyen de la séance |
| `candles[].o` | number | prix moyen de la séance précédente (pour le premier point : le sien) ; ce n'est pas un prix d'ouverture |
| `candles[].h` | number | le plus haut entre le prix maximum publié, `o` et `c` |
| `candles[].l` | number | le plus bas entre le prix minimum publié, `o` et `c` |

Exemple d'un produit sans série officielle :

```sh
curl -s https://hallesx.com/api/v1/products/shiitake-frais
```

```json
{
  "product": { "slug": "shiitake-frais", "symbol": "SHI", "name": "Shiitaké frais", "category": "champignons", "unit": "kg", "seasons": ["printemps", "ete", "automne", "hiver"] },
  "price_status": "indicatif",
  "session_date": null,
  "reference": null,
  "quote": { "slug": "shiitake-frais", "price": 14.84, "change24h": 1, "change7d": -5.2, "change30d": 9.9, "high30": 16.83, "low30": 13.79, "history": ["…"], "spark": ["…"] },
  "markets": [],
  "candles": { "source": "sim", "candles": [{ "t": "J-58", "o": 16.6, "h": 17.1, "l": 15.77, "c": 16.26 }, "…"] }
}
```

**Erreurs** : slug inconnu, HTTP 404 `{"error":"not_found"}`.

## GET /api/v1/markets

Les marchés et séries RNM suivis qui ont au moins une séance (77 le 11 décembre 2026), du plus grand nombre de séances au plus petit. Ce sont des marchés de gros (MIN), des bassins de production, des cadrans, des séries nationales, quelques marchés étrangers (Berlin, Munich, Belgique) et des relevés au détail (« Détail GMS ») : le nom l'indique.

```sh
curl -s https://hallesx.com/api/v1/markets
```

```json
[
  { "slug": "rungis", "name": "MIN de Rungis", "code": 123, "sessions": 645, "labels": 1157, "firstDate": "2018-01-04", "lastDate": "2026-12-11" },
  { "slug": "lyon-corbas", "name": "Marché de Lyon-Corbas carreau", "code": 96, "sessions": 510, "labels": 157, "firstDate": "2018-01-04", "lastDate": "2026-12-10" },
  "…",
  { "slug": "min-nice", "name": "MIN de Nice", "code": 31, "sessions": 26, "labels": 234, "firstDate": "2026-05-11", "lastDate": "2026-12-07" },
  "…"
]
```

| Champ | Type | Sens |
|---|---|---|
| `slug` | string | identifiant du marché, à passer à `/mercuriale/{marketSlug}` |
| `name` | string | nom du marché ou de la série |
| `code` | number | code numérique du marché au RNM |
| `sessions` | number | nombre de séances conservées par HallesX |
| `labels` | number | nombre de libellés distincts relevés |
| `firstDate` | string | première séance conservée, `AAAA-MM-JJ` |
| `lastDate` | string | dernière séance, `AAAA-MM-JJ` |

## GET /api/v1/mercuriale/{marketSlug}

Tous les libellés cotés à la dernière séance d'un marché, par ordre alphabétique. La date de cette séance n'est pas dans la réponse : c'est `lastDate` du marché dans `/markets`.

| Paramètre | Où | Sens |
|---|---|---|
| `marketSlug` | chemin | `slug` d'un marché de `/markets`, par exemple `rungis` |

```sh
curl -s https://hallesx.com/api/v1/mercuriale/min-nice
```

```json
{
  "market": "min-nice",
  "session": [
    { "label": "AIL violet sec Espagne cat.I 70-90mm sac 5kg", "price": 5.4, "min": 5, "max": 6, "delta": 0 },
    { "label": "CÈPE U.E. pied coupé cat.I moyen plateau", "price": 48, "min": null, "max": null, "delta": 0 },
    { "label": "POIREAU France cat.I", "price": 1.9, "min": 1.6, "max": 2.6, "delta": -5 },
    { "label": "RAISIN Aledo U.E. cat.I plateau", "price": 4.15, "min": 4, "max": 4.5, "delta": null },
    "…"
  ]
}
```

| Champ | Type | Sens |
|---|---|---|
| `market` | string | le slug demandé |
| `session` | object[] | un élément par libellé coté à la dernière séance |
| `session[].label` | string | libellé RNM exact |
| `session[].price` | number | prix moyen de la séance, en euros, tel que publié pour ce libellé (pour un libellé « (les 10 bottes) », le prix porte sur le lot) |
| `session[].min`, `session[].max` | number \| null | prix minimum et maximum, `null` s'ils ne sont pas publiés |
| `session[].delta` | number \| null | évolution en % depuis la séance précédente où ce libellé était coté ; `null` s'il n'y en a pas |

**Erreurs** : marché inconnu ou sans séance publiée, HTTP 404 `{"error":"not_found_or_pending"}`.

## GET /api/v1/producers

L'annuaire des opérateurs certifiés en agriculture biologique, repris du registre public de l'Agence Bio (data.gouv.fr) : les producteurs (environ 61 000) ou les importateurs. L'API ne renvoie ni téléphone, ni nom du gérant, ni adresse, ni position GPS : ces informations restent sur la fiche de l'opérateur (`url`).

| Paramètre | Où | Sens |
|---|---|---|
| `q` | requête | texte cherché dans le nom (`n`), le nom du gérant, la commune (`ville`) et les productions (`prods`) ; sans distinction de majuscules, mais les accents comptent (« eleveur » ne trouve pas « éleveur ») |
| `dept` | requête | code de département exact tel qu'enregistré : `26`, `06` (et non `6`), `2A`, `974` |
| `role` | requête | `imp` pour les importateurs ; toute autre valeur ou l'absence du paramètre donne les producteurs |
| `filiere` | requête | `fl` pour ne garder que les opérateurs ayant au moins une production de fruits, légumes ou herbes ; par défaut, tous |

Au plus 500 éléments sont renvoyés, dans l'ordre du registre. Il n'y a pas de pagination : affinez avec `q` et `dept`.

```sh
curl -s "https://hallesx.com/api/v1/producers?q=miel&dept=26"
```

Réponse (52 éléments ; un seul est montré ; dans cette documentation, la dénomination est masquée) :

```json
{
  "count": 52,
  "capped": false,
  "items": [
    {
      "n": "…",
      "rs": "EARL DELICES AU MIEL",
      "siret": "88092727200018",
      "naf": "01.49Z",
      "ville": "ROUSSAS",
      "cp": "26230",
      "dept": "26",
      "prods": ["Lavandin", "Tournesol", "Huiles essentielles", "Blé tendre", "…"],
      "cats": [],
      "acts": ["Production", "Préparation"],
      "reseau": null,
      "organisme": "Ecocert France",
      "web": null,
      "depuis": "2021",
      "ventePart": false,
      "venteGros": true,
      "fl": true,
      "url": "https://hallesx.com/producteurs/annuaire/88092727200018"
    },
    "…"
  ]
}
```

| Champ | Type | Sens |
|---|---|---|
| `count` | number | nombre d'éléments renvoyés (au plus 500), pas le nombre total de résultats |
| `capped` | boolean | `true` quand 500 éléments sont renvoyés : la liste est probablement tronquée |
| `items` | object[] | les opérateurs |
| `items[].n` | string | dénomination courante (à défaut, raison sociale) |
| `items[].rs` | string \| null | raison sociale |
| `items[].siret` | string \| null | SIRET, `null` si absent |
| `items[].naf` | string \| null | code NAF |
| `items[].ville` | string | commune (peut commencer par une espace) |
| `items[].cp` | string | code postal |
| `items[].dept` | string | code de département |
| `items[].prods` | string[] | productions déclarées |
| `items[].cats` | string[] | catégories de l'annuaire (par exemple « Vente aux consommateurs », « Grossistes ») |
| `items[].acts` | string[] | activités (« Production », « Préparation », « Distribution »…) |
| `items[].reseau` | string \| null | réseau déclaré |
| `items[].organisme` | string | organisme certificateur |
| `items[].web` | string \| null | premier site web déclaré |
| `items[].depuis` | string \| null | année du premier engagement en bio |
| `items[].ventePart` | boolean | vend aux particuliers, d'après l'annuaire |
| `items[].venteGros` | boolean | vend aux professionnels, d'après l'annuaire |
| `items[].fl` | boolean | au moins une production de fruits, légumes ou herbes (classement HallesX) |
| `items[].url` | string | fiche de l'opérateur sur hallesx.com |

Une fiche de l'annuaire n'est pas une recommandation de HallesX ; la certification se vérifie sur le certificat en cours de l'opérateur. Beaucoup de fiches concernent des exploitants individuels : si vous réutilisez ces données, le RGPD s'applique.

## GET /api/v1/halles

Les marchés de gros pour lesquels HallesX affiche une fiche, avec la mercuriale officielle qui leur est rattachée (12 le 11 décembre 2026). HallesX n'est pas partenaire de ces marchés.

```sh
curl -s https://hallesx.com/api/v1/halles
```

```json
[
  { "slug": "min-des-arnavaux", "name": "MIN des Arnavaux", "city": "Marseille", "address": "112 av. du Marché National, 13014 Marseille",
    "open": "lun – sam · 4 h 30 – 11 h", "mercuriale": "min-marseille", "note": null },
  { "slug": "carreau-de-chateaurenard", "name": "MIN de Châteaurenard", "city": "Châteaurenard", "address": "Route d'Avignon, 13160 Châteaurenard",
    "open": "lun – sam · 5 h – 11 h", "mercuriale": "avignon-cavaillon", "note": "cotations du MIN d'Avignon-Cavaillon, place voisine (12 km)" },
  "…"
]
```

| Champ | Type | Sens |
|---|---|---|
| `slug` | string | identifiant de la fiche sur hallesx.com |
| `name` | string | nom du marché |
| `city` | string | commune |
| `address` | string | adresse |
| `open` | string | jours et heures d'ouverture tels qu'affichés sur hallesx.com ; vérifiez-les auprès du marché |
| `mercuriale` | string \| null | slug de la mercuriale rattachée, utilisable avec `/mercuriale/{marketSlug}` |
| `note` | string \| null | précision quand la mercuriale est celle d'un marché voisin |

## GET /api/v1/graph

Un graphe de nœuds typés et de relations, construit par HallesX à partir du catalogue, des marchés RNM, de l'annuaire bio, des registres HVE et des acheteurs, et des marchés locaux d'OpenStreetMap. Trois formes d'appel ; si `q` et `node` sont tous deux donnés, `q` l'emporte.

Le graphe ne contient que des données réelles : les fermes de démonstration du site n'y figurent pas.

### Statistiques : `GET /api/v1/graph`

```json
{ "nodes": 86081, "edges": 86012, "byType": { "halle": 12, "market": 77, "product": 159, "category": 10, "dept": 106, "operator": 32358, "hve": 16824, "buyer": 35861, "localmarket": 674 } }
```

| Champ | Type | Sens |
|---|---|---|
| `nodes` | number | nombre de nœuds |
| `edges` | number | nombre de relations |
| `byType` | object | nombre de nœuds par type |

### Recherche : `GET /api/v1/graph?q=texte`

Au plus 20 nœuds dont le libellé contient le texte (sans distinction de majuscules).

```sh
curl -s "https://hallesx.com/api/v1/graph?q=tomate"
```

```json
[
  { "key": "market:bassins-du-grand-ouest-tomate-bio", "label": "Bassins du Grand-Ouest : tomate bio", "type": "market" },
  { "key": "product:tomate-coeur-de-boeuf", "label": "Tomate Cœur de Bœuf", "type": "product" },
  "…"
]
```

### Voisins d'un nœud : `GET /api/v1/graph?node=type:slug`

Le nœud et ses voisins, regroupés par relation : `RELATION` pour les relations sortantes, `←RELATION` pour les entrantes ; au plus 25 voisins par relation.

```sh
curl -s "https://hallesx.com/api/v1/graph?node=product:poireau"
```

```json
{
  "key": "product:poireau",
  "label": "Poireau",
  "type": "product",
  "neighbors": {
    "IN_CATEGORY": [{ "key": "category:legumes", "label": "legumes", "type": "category" }],
    "QUOTED_ON": [{ "key": "market:avignon-cavaillon", "label": "avignon-cavaillon", "type": "market" }]
  }
}
```

| Champ | Type | Sens |
|---|---|---|
| `key` | string | `type:slug` |
| `label` | string | libellé ; pour certains nœuds, c'est simplement le slug ou le code |
| `type` | string | type du nœud |
| `neighbors` | object | relation, puis liste de `{ key, label, type }` |

**Types de nœuds**

| Type | Contenu | Slug |
|---|---|---|
| `product` | produit du catalogue HallesX | slug de `/products` |
| `market` | marché ou série RNM | slug de `/markets` |
| `halle` | marché de gros de `/halles` | slug de `/halles` |
| `category` | catégorie de produit | `legumes`, `fruits`… |
| `dept` | département | code (`26`, `2A`, `974`…) |
| `operator` | opérateur bio de l'Agence Bio, au plus 400 par département | SIRET, ou `id` suivi de l'identifiant Agence Bio |
| `hve` | exploitation certifiée HVE, au plus 400 par département | `hve` suivi d'un numéro d'ordre, qui peut changer d'une mise à jour à l'autre |
| `buyer` | acheteur de la restauration collective, au plus 400 par département | `buyer` suivi d'un numéro d'ordre, qui peut changer |
| `localmarket` | marché local d'OpenStreetMap | identifiant OpenStreetMap |

**Relations**

| Relation | De → vers | Sens |
|---|---|---|
| `QUOTED_ON` | `product` → `market` | marché de la série de référence du produit |
| `IN_CATEGORY` | `product` → `category` | catégorie du produit |
| `BACKED_BY` | `halle` → `market` | mercuriale rattachée au marché de gros |
| `IN_DEPT` | `operator`, `hve`, `buyer`, `localmarket` → `dept` | département |

**Erreurs** : nœud inconnu, HTTP 404 `{"error":"node_not_found"}`.

## Erreurs

| Statut | Corps | Cas |
|---|---|---|
| 404 | `{"error":"not_found"}` | `/products/{slug}` : produit inconnu |
| 404 | `{"error":"not_found_or_pending"}` | `/mercuriale/{marketSlug}` : marché inconnu ou sans séance |
| 404 | `{"error":"node_not_found"}` | `/graph?node=…` : nœud inconnu |
| 404 | `{"error":"unknown_endpoint"}` | tout autre chemin sous `/api/v1` |
| 500 | `{"error":"internal"}` | erreur du serveur |

## Limites d'usage

Le code de l'API REST n'applique pas de quota chiffré à ce jour. Mettez vos résultats en cache, préférez `/products` (tout le catalogue en un appel) à une boucle sur `/products/{slug}`, et espacez vos appels. Les prix ne changent qu'à la publication de nouvelles séances.

## Limites connues

Constatées le 11 décembre 2026 :

- Deux formats de date coexistent : `JJ/MM/AAAA` pour `session_date` de `/products` et du premier niveau de `/products/{slug}`, `AAAA-MM-JJ` partout ailleurs.
- `change24h`, `change7d`, `change30d` comparent des séances, pas des jours de calendrier.
- `/producers` : `count` est le nombre d'éléments renvoyés (500 au plus), pas le total.
