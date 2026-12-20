"""Réduit la table Ciqual 2025 (Anses) aux champs utiles.
Usage : python3 -I outils/ciqual.py ciqual_2025_complete.json data/ciqual.json
Sortie : [nom, kcal, protéines, glucides, lipides, fibres, liquide] pour 100 g."""
import json, re, sys
src, out = sys.argv[1], sys.argv[2]
def num(v):
    v = (v or "").strip().replace(",", ".")
    if v in ("", "-"): return None
    if v.lower().startswith("trace"): return 0.0
    if v.startswith("<"): return round(float(v[1:].strip()) / 2, 2)
    return float(v)
rows, sans, recalc = [], 0, 0
for x in json.load(open(src)):
    if x["alim_grp_code"] == "11": continue  # aliments infantiles
    c = x["composition"]
    g = lambda k: num(c.get(k, {}).get("valeur"))
    k = g("Energie, Règlement UE N° 1169/2011 (kcal/100 g)")
    if k is None: k = g("Energie, N x facteur Jones, avec fibres (kcal/100 g)")
    p = g("Protéines, N x facteur de Jones (g/100 g)")
    if p is None: p = g("Protéines, N x 6.25 (g/100 g)")
    gl, l = g("Glucides (g/100 g)"), g("Lipides (g/100 g)")
    f, a = g("Fibres alimentaires (g/100 g)") or 0, g("Alcool (éthanol) (g/100 g)") or 0
    if None in (p, gl, l): sans += 1; continue
    if k is None: k = 4*p + 4*gl + 9*l + 2*f + 7*a; recalc += 1
    liq = 1 if x["alim_grp_code"] == "06" and not re.search(r"poudre|sec, |feuille|moulu|lyophilis|concentré|sirop", x["alim_nom_fr"], re.I) else 0
    if re.match(r"Lait (entier|demi|écrémé|de vache|de chèvre|de brebis|UHT|pasteurisé)", x["alim_nom_fr"]) and "poudre" not in x["alim_nom_fr"]: liq = 1
    r = lambda v: round(v, 1) if v % 1 else int(v)
    rows.append([x["alim_nom_fr"], round(k), r(p), r(gl), r(l), r(f), liq])
rows.sort(key=lambda r: (len(r[0]), r[0]))
json.dump(rows, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
bad = [r for r in rows if r[1] > 60 and not r[6] and abs(4*r[2]+4*r[3]+9*r[4]+2*r[5]-r[1]) > .25*r[1]]
print(len(rows), "gardés,", sans, "écartés (macros manquantes),", recalc, "kcal recalculées,", len(bad), "incohérents", bad[:8])
