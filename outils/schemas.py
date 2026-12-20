"""Prépare les schémas d'exercices. Usage : python3 outils/schemas.py <dépôt everkinetic/data> img/ex
Traits noirs sur fond transparent (le mode sombre les inverse en CSS). Les figures absentes d'Everkinetic sont dessinées ici."""
import sys, glob, json, os
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); SIZE = (380, 300)
def save(im, name):  # im : niveaux de gris, trait noir sur blanc
    box = im.point(lambda v: 255 if v < 200 else 0).getbbox(); im = im.crop(box); im.thumbnail((SIZE[0] - 12, SIZE[1] - 12), Image.LANCZOS)
    c = Image.new("L", SIZE, 255); c.paste(im, ((SIZE[0] - im.width) // 2, SIZE[1] - im.height - 6)); a = c.point(lambda v: (255 - v) // 17 * 17)
    r = Image.new("RGBA", SIZE, (13, 17, 23, 0)); r.putalpha(a); r.save(f"{out}/{name}.webp", lossless=True, method=6)
EK = [19, 90, 96, 109, 112, 115, 130, 137, 152, 249, 266, 270, 291, 305, 340, 374, 398, 401, 436, 468, 474, 870, 878, 887, 888, 893, 905, 906, 919, 937, 947, 955, 961, 962, 974, 977, 1004, 1012, 1031, 1034, 1040]
by = {int(e["id"]): e for e in json.load(open(f"{src}/exercises.json"))}
for i in EK:
    f = sorted(glob.glob(f"{src}/src/exercises/{by[i]['id_num']}/*.png")); assert len(f) == 2, i
    for k, p in enumerate(f, 1):
        q = Image.open(p).convert("RGBA"); b = Image.new("RGBA", q.size, "white"); b.alpha_composite(q); save(b.convert("L"), f"ek{i}-{k}")
K = 8
def draw(name, k, o):
    im = Image.new("L", (104 * K, 104 * K), 255); d = ImageDraw.Draw(im); P = lambda p: ((p[0] + 4) * K, (p[1] + 4) * K)
    def tube(pts, w):
        for col, ww in ((0, w), (255, w - 1.7)):
            for a, b in zip(pts, pts[1:]): d.line([P(a), P(b)], fill=col, width=int(ww * K))
            for p in pts: x, y = P(p); r = ww * K / 2; d.ellipse([x - r, y - r, x + r, y + r], fill=col)
    def line(a, b, w=0.9): d.line([P(a), P(b)], fill=0, width=int(w * K))
    def circ(p, r, w=1): x, y = P(p); r *= K; d.ellipse([x - r, y - r, x + r, y + r], fill=255, outline=0, width=int(w * K))
    for l in o.get("back", []): line(*l, 1.1)
    for l in o.get("cable", []): line(*l, 0.6)
    if "farleg" in o: tube([o["hip"], *o["farleg"]], 6.5)
    if "fararm" in o: tube([o["neck"], *o["fararm"]], 5)
    if "leg" in o: tube([o["hip"], *o["leg"]], 8); tube([o["neck"], o["hip"]], 11)
    if "shoulders" in o: tube(o["shoulders"], 13)
    circ(o["head"], 6)
    for w in o.get("weight", []): circ(w, o.get("wr", 3.4), 1.2)
    for a in o.get("arms", []): tube(a, 5.5)
    if "arm" in o: tube([o["neck"], *o["arm"]], 5.5)
    for l in o.get("front", []): line(*l, 1.1)
    save(im, f"ft-{name}-{k}")
G = [((0, 88), (100, 88))]
std = lambda x=0, y=0: dict(head=(50 + x, 11 + y), neck=(49 + x, 24 + y), hip=(48 + x, 50 + y), leg=[(49 + x, 67 + y), (48 + x, 84), (55 + x, 85)])
hinge = dict(head=(73, 31), neck=(62, 38), hip=(36, 49), leg=[(45, 65), (46, 84), (53, 85)])
bridge = lambda hip, knee, ank: dict(head=(9, 79), neck=(21, 81), hip=hip, leg=[knee, ank, (ank[0] + 7, ank[1] + 1)], arm=[(33, 84), (44, 84)], back=G)
F = {
 "rdl": ({**std(), "arm": [(50, 38), (52, 51)], "weight": [(53, 54)], "back": G}, {**hinge, "arm": [(60, 51), (57, 65)], "weight": [(57, 68)], "back": G}),
 "rdlb": ({**std(), "arm": [(50, 38), (52, 51)], "weight": [(53, 54)], "wr": 8, "back": G}, {**hinge, "arm": [(60, 51), (57, 65)], "weight": [(57, 68)], "wr": 8, "back": G}),
 "pull": ({**hinge, "arm": [(52, 54), (40, 66)], "cable": [((2, 80), (40, 66))], "back": G + [((2, 20), (2, 88))]}, {**std(), "arm": [(50, 38), (51, 52)], "cable": [((2, 80), (46, 56))], "back": G + [((2, 20), (2, 88))]}),
 "pont": (bridge((47, 81), (61, 58), (66, 83)), bridge((45, 64), (65, 57), (66, 83))),
 "talons": (bridge((47, 81), (66, 66), (81, 83)), bridge((45, 66), (67, 63), (81, 83))),
 "hip": ({"head": (13, 44), "neck": (25, 50), "hip": (45, 75), "leg": [(63, 57), (68, 84), (75, 85)], "weight": [(47, 65)], "wr": 5, "back": G + [((8, 58), (24, 58)), ((24, 58), (24, 88)), ((8, 58), (8, 88))]}, {"head": (14, 41), "neck": (25, 49), "hip": (49, 53), "leg": [(68, 53), (69, 84), (76, 85)], "weight": [(50, 42)], "wr": 5, "back": G + [((8, 58), (24, 58)), ((24, 58), (24, 88)), ((8, 58), (8, 88))]}),
 "pallof": ({"head": (50, 62), "shoulders": [(38, 64), (62, 64)], "arms": [[(36, 62), (33, 50), (50, 46)], [(64, 62), (67, 50), (50, 46)]], "cable": [((0, 46), (50, 46))], "back": [((0, 20), (0, 76))]}, {"head": (50, 62), "shoulders": [(38, 64), (62, 64)], "arms": [[(37, 60), (42, 38), (50, 18)], [(63, 60), (58, 38), (50, 18)]], "cable": [((0, 46), (50, 18))], "back": [((0, 20), (0, 76))]}),
 "bug": ({"head": (12, 79), "neck": (24, 81), "hip": (50, 81), "leg": [(53, 59), (72, 59)], "farleg": [(56, 60), (75, 60)], "arm": [(25, 64), (26, 47)], "fararm": [(28, 64), (30, 47)], "back": G}, {"head": (12, 79), "neck": (24, 81), "hip": (50, 81), "leg": [(70, 76), (92, 72)], "farleg": [(55, 59), (74, 59)], "arm": [(10, 66), (-2, 58)], "fararm": [(27, 64), (29, 47)], "back": G}),
 "cote": ({"head": (9, 74), "neck": (21, 77), "hip": (50, 80), "leg": [(70, 79), (91, 79)], "farleg": [(70, 83), (91, 84)], "arm": [(34, 72), (46, 75)], "back": G}, {"head": (9, 74), "neck": (21, 77), "hip": (50, 80), "leg": [(67, 64), (85, 48)], "farleg": [(70, 83), (91, 84)], "arm": [(34, 72), (46, 75)], "back": G}),
 "face": ({**std(-20), "arm": [(46, 24), (62, 23)], "cable": [((62, 23), (98, 20))], "back": G + [((98, 8), (98, 88))]}, {**std(-20), "arm": [(17, 27), (34, 18)], "cable": [((36, 18), (98, 20))], "back": G + [((98, 8), (98, 88))]}),
 "appui": ({"head": (77, 27), "neck": (67, 36), "hip": (42, 61), "leg": [(31, 72), (18, 85)], "arm": [(68, 53), (68, 70)], "weight": [(68, 73)], "back": G + [((46, 72), (80, 38)), ((62, 56), (62, 88))]}, {"head": (77, 27), "neck": (67, 36), "hip": (42, 61), "leg": [(31, 72), (18, 85)], "arm": [(50, 36), (59, 52)], "weight": [(60, 55)], "back": G + [((46, 72), (80, 38)), ((62, 56), (62, 88))]}),
 "mollet": ({"head": (9, 33), "neck": (15, 45), "hip": (29, 69), "leg": [(51, 54), (72, 39), (75, 30)], "back": [((4, 46), (24, 80)), ((24, 80), (44, 78)), ((68, 20), (88, 50))]}, {"head": (9, 33), "neck": (15, 45), "hip": (29, 69), "leg": [(51, 54), (72, 39), (82, 34)], "back": [((4, 46), (24, 80)), ((24, 80), (44, 78)), ((76, 18), (96, 48))]}),
 "pullover": ({"head": (49, 17), "neck": (42, 28), "hip": (32, 52), "leg": [(37, 68), (34, 84), (41, 85)], "arm": [(57, 21), (72, 15)], "cable": [((72, 15), (97, 4))], "back": G + [((98, 2), (98, 88))]}, {"head": (49, 17), "neck": (42, 28), "hip": (32, 52), "leg": [(37, 68), (34, 84), (41, 85)], "arm": [(50, 42), (45, 56)], "cable": [((45, 56), (97, 4))], "back": G + [((98, 2), (98, 88))]}),
 "devel": ({**std(), "arm": [(40, 36), (54, 31)], "cable": [((2, 28), (54, 31))], "back": G + [((2, 10), (2, 88))]}, {**std(), "arm": [(64, 28), (79, 28)], "cable": [((2, 28), (79, 28))], "back": G + [((2, 10), (2, 88))]}),
 "epel": ({**std(0, 12), "leg": [(49, 74), (48, 84), (55, 85)], "arm": [(54, 50), (60, 34)], "cable": [((52, 86), (60, 34))], "back": G}, {**std(0, 12), "leg": [(49, 74), (48, 84), (55, 85)], "arm": [(57, 20), (56, 3)], "cable": [((52, 86), (56, 3))], "back": G}),
 "ysol": ({"head": (18, 78), "neck": (30, 80), "hip": (56, 81), "leg": [(75, 82), (94, 83)], "arm": [(17, 85), (3, 85)], "back": G}, {"head": (18, 76), "neck": (30, 79), "hip": (56, 81), "leg": [(75, 82), (94, 83)], "arm": [(17, 68), (3, 60)], "back": G}),
}
for n, (a, b) in F.items(): draw(n, 1, a); draw(n, 2, b)
fs = glob.glob(f"{out}/*.webp"); print(len(fs), "images,", sum(map(os.path.getsize, fs)) // 1024, "Ko")
