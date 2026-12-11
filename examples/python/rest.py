#!/usr/bin/env python3
"""API REST HallesX v1 : exemple en Python 3.8 ou plus, bibliothèque standard uniquement.

Usage :   python examples/python/rest.py [produit] [marché]
Exemple : python examples/python/rest.py poireau rungis

Trois appels :
  1. GET /api/v1/markets               les marchés suivis, pour vérifier le slug et la date de séance
  2. GET /api/v1/products/{produit}    relevés officiels du produit, marché par marché
  3. GET /api/v1/mercuriale/{marché}   dernière séance complète du marché, filtrée sur le produit
"""
import json
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://hallesx.com/api/v1"
HEADERS = {"Accept": "application/json", "User-Agent": "hallesx-api-example/1.0"}

if hasattr(sys.stdout, "reconfigure") and (sys.stdout.encoding or "").lower() not in ("utf-8", "utf8"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # sortie redirigée sous Windows, par exemple


def get(path):
    req = urllib.request.Request(BASE + path, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            return json.load(res)
    except urllib.error.HTTPError as e:
        try:
            detail = json.load(e).get("error", "")
        except ValueError:
            detail = ""
        raise SystemExit(f"GET {path} : HTTP {e.code} {detail}".strip())


def plain(s):
    """majuscules sans accents, pour comparer un nom de produit et un libellé RNM"""
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").upper()


def eur(n):
    return f"{n:.2f} €" if isinstance(n, (int, float)) else "-"


def pct(n):
    return f"{n:+.1f} %" if isinstance(n, (int, float)) else "-"


def cut(s, width):
    s = "-" if s is None else str(s)
    return s if len(s) <= width else s[: width - 1] + "…"


def table(rows, columns):
    """columns = [(titre, fonction, largeur max, aligné à droite)]"""
    cells = [[cut(fn(r), w) for (_, fn, w, _) in columns] for r in rows]
    widths = [max([len(c[0])] + [len(row[i]) for row in cells]) for i, c in enumerate(columns)]

    def line(vals):
        return "  ".join(v.rjust(widths[i]) if columns[i][3] else v.ljust(widths[i]) for i, v in enumerate(vals))

    print(line([c[0] for c in columns]))
    print("  ".join("-" * w for w in widths))
    for row in cells:
        print(line(row))


def main():
    product = sys.argv[1] if len(sys.argv) > 1 else "poireau"
    market = sys.argv[2] if len(sys.argv) > 2 else "rungis"

    # 1. le marché existe-t-il, et de quand date sa dernière séance ?
    markets = get("/markets")
    m = next((x for x in markets if x["slug"] == market), None)
    if m is None:
        print(f"Marché « {market} » inconnu. Quelques slugs valides :")
        print(", ".join(x["slug"] for x in markets[:10]))
        return
    print(f"\n{m['name']} : {m['sessions']} séances de {m['firstDate']} à {m['lastDate']}, {m['labels']} libellés relevés")

    # 2. le produit, sa série de référence et ses relevés par marché
    p = get("/products/" + urllib.parse.quote(product))
    status = p["price_status"]
    print(f"\n{p['product']['name']} : {eur(p['quote']['price'])} / {p['product']['unit']} ({status}"
          + (f", séance du {p['session_date']})" if p["session_date"] else ")"))
    if p["reference"]:
        print(f"Série de référence : {p['reference']['label']}, {p['reference']['market']}")
    if status == "indicatif":
        print("Aucune série officielle : ce prix est indicatif, ce n'est pas une cotation.")
    print(f"\nRelevés officiels des 21 derniers jours ({len(p['markets'])} marché(s)) :\n")
    table(p["markets"][:10], [
        ("Marché", lambda r: r["market"], 34, False),
        ("Libellé RNM", lambda r: r["label"], 44, False),
        ("Séance", lambda r: r["session_date"], 10, False),
        ("Prix", lambda r: eur(r["price"]), 10, True),
    ])

    # 3. la mercuriale du marché choisi, limitée aux libellés de l'espèce
    species = plain(p["reference"]["label"].split()[0]) if p["reference"] else plain(p["product"]["name"].split()[0])
    merc = get("/mercuriale/" + urllib.parse.quote(market))
    rows = [r for r in merc["session"] if plain(r["label"]).startswith(species)]
    print(f"\nMercuriale {m['name']} du {m['lastDate']} : {len(rows)} libellé(s) {species} sur {len(merc['session'])}\n")
    table(rows[:15], [
        ("Libellé RNM", lambda r: r["label"], 50, False),
        ("Moyen", lambda r: eur(r["price"]), 9, True),
        ("Min", lambda r: eur(r["min"]), 9, True),
        ("Max", lambda r: eur(r["max"]), 9, True),
        ("Var.", lambda r: pct(r["delta"]), 8, True),
    ])
    print("\nVar. = évolution depuis la séance précédente où le libellé était coté.")
    print("Source des prix : RNM / FranceAgriMer, via https://hallesx.com")


if __name__ == "__main__":
    main()
