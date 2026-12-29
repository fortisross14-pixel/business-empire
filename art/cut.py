"""Cuts one Gemini sheet into game pictures.   python3 art/cut.py <sheet name> <image file>   (needs numpy, pillow, opencv-python-headless)

The turquoise background is taken out, so glass becomes see-through and shadows stay soft.
The magenta parts leave the picture and become a second, grey "paint" image: the game fills it
with the brand's color and logo, with the original light and shade.
People and characters have no brand parts: they are only cut out. On places only the player's own buildings are painted.
By hand, in art/fixes.json (per picture): in sheet pixels "clean" [[x, y, w, h]] wipes a mark away, "wipe" 1 wipes the magenta away, "fill" [[r, g, b], [x, y], ...] covers an area with one color (or several: a list of points for each), "copy" [x, y, w, h, middle] mirrors a piece to the other side of the middle, "bare" [[x, y, w, h]] is background, "paint" [[x, y], ...] makes an
area magenta ("shade" 1 keeps its light); "tint" [r, g, b] paints everything of that color, "hue" also its lights and darks ("in" [[x, y, w, h]] only there); "own" [[x, y, w, h]] is turquoise that belongs to a person; "skip" 1 leaves the picture out; "solid" 1: nothing in it is glass; "body" [[x, y], ...] belongs to the object; "area" [x0, y0, x1, y1] is all of it;
in pixels of the cut picture "label", "twin" and "tag" say where to print (0 = not).
Result, all in src/game/render/pictures: <sheet>.webp, <sheet>-paint.webp and <sheet>.json (where each picture and its label is)
"""
import json, os, sys
import cv2, numpy as np
from PIL import Image

name, file = sys.argv[1], sys.argv[2]; root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = json.load(open(f"{root}/art/pictures.json")); sheet = next(s for s in spec["sheets"] if s["file"] == name); fixes = json.load(open(f"{root}/art/fixes.json")).get(name, {})
plain = name.startswith(("people", "characters")); drawn = not name.startswith("products"); OWN = ("hq", "factory", "warehouse", "lab", "studio", "shop")
COLS, ROWS = sheet.get("cols", 10), sheet.get("rows", 5); src = Image.open(file).convert("RGB")
if COLS != 10: src = src.resize((COLS * 290, round(src.height * COLS * 290 / src.width)), Image.LANCZOS)  # fewer, larger pictures: brought to the size all sizes below are made for
C = np.array(src); H, W, _ = C.shape
def cell(i): return np.s_[i // COLS * H // ROWS:(i // COLS + 1) * H // ROWS, i % COLS * W // COLS:(i % COLS + 1) * W // COLS]
wipe = np.zeros((H, W), np.uint8)
for i, c in enumerate(sheet["cells"]):  # what to take away or to paint before anything else
    f = fixes.get(c["id"], {})
    for x, y, w, h in f.get("bare", []): C[y:y + h, x:x + w] = np.median(C[:20].reshape(-1, 3), 0)
    if "copy" in f: x, y, w, h, m = f["copy"]; to = np.s_[y:y + h, 2 * m - x - w:2 * m - x]; e = np.minimum(np.linspace(0, w / 7, w), 1)[None, :, None] * np.minimum(np.linspace(h / 14, 0, h), 1)[:, None, None]; C[to] = (C[y:y + h, x:x + w][:, ::-1] * e + C[to] * (1 - e)).round()
    if "fill" in f: q = f["fill"][1:]; cv2.fillPoly(C, [np.array(z, np.int32) for z in (q if isinstance(q[0][0], list) else [q])], f["fill"][0], cv2.LINE_AA)
    for x, y, w, h in f.get("clean", []): wipe[y:y + h, x:x + w] = 1
    if f.get("wipe"): hsv = cv2.cvtColor(C[cell(i)], cv2.COLOR_RGB2HSV); wipe[cell(i)] |= cv2.dilate(((hsv[..., 0] > 145) & (hsv[..., 0] < 172) & (hsv[..., 1] > 40)).astype(np.uint8), np.ones((5, 5), np.uint8), iterations=2)
if wipe.any(): C = cv2.inpaint(C, wipe, 4, cv2.INPAINT_TELEA)
for c in sheet["cells"]:
    f = fixes.get(c["id"], {})
    if "paint" in f:
        m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [(np.array(f["paint"], float) * 8).round().astype(np.int32)], 255, cv2.LINE_AA, 3); m = m[..., None] / 255; y = C @ np.array([.299, .587, .114]); on = m[..., 0] > .5; k = np.clip(y / np.percentile(y[on], 85), .5, 1.06)[..., None] if f.get("shade") else 1
        C = (C * (1 - m) + np.clip(np.array([247, 26, 172]) * k, 0, 255) * m).round().astype(np.uint8)
C = C.astype(np.float64); R, G, B = C[..., 0], C[..., 1], C[..., 2]
yy, xx = np.mgrid[0:H, 0:W]; X, Y = xx / W - .5, yy / H - .5

# 1. The background is not perfectly even: fit a smooth surface through it.
base = np.median(C[:20].reshape(-1, 3), 0); ok = np.abs(C - base).max(-1) < 22; T = np.stack([np.ones_like(X), X, Y, X * X, Y * Y, X * Y], -1)
for _ in range(3):
    k = np.flatnonzero(ok)[::97]; coef = np.linalg.lstsq(T.reshape(-1, 6)[k], C.reshape(-1, 3)[k], rcond=None)[0]; bg = T @ coef; ok = np.abs(C - bg).max(-1) < 9

# 2. What is turquoise is background, shadow on it, or seen through glass. Work with lightness and tint apart: the tint says how much background is in it.
def split(c): y = c @ np.array([.299, .587, .114]); return y, np.stack([(c[..., 2] - y) * .564, (c[..., 0] - y) * .713], -1)
k3 = np.ones((3, 3), np.uint8); Y0, T0 = split(bg); Y1, T1 = split(C); T1 = np.dstack([cv2.medianBlur(T1[..., i].astype(np.float32), 5) for i in (0, 1)]).astype(np.float64)
t = (T1 * T0).sum(-1) / (T0 * T0).sum(-1); miss = np.linalg.norm(T1 - t[..., None] * T0, axis=-1); like = np.clip((t - .04) / .08, 0, 1) * np.clip((15 - miss) / 6, 0, 1); t = np.clip(np.minimum(t, Y1 / Y0), 0, 1); grey = np.clip(Y1 - t * Y0, 0, 255)
# The objects: everything that is not turquoise or lighter than it, closed up. A gap inside stays open only if plain background shows through it.
obj = cv2.morphologyEx((((like < .5) | (grey > 16) | (Y1 < .42 * Y0)) & (np.abs(C - bg).max(-1) > 14)).astype(np.uint8), cv2.MORPH_OPEN, k3); obj = cv2.morphologyEx(obj, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
if drawn:  # nothing is glass here: only plain background goes, and a light shadow on it
    far = np.abs(C - bg).max(-1); dark = Y1 / Y0; low = 2 if name.startswith("people") else .66
    obj = (((far > 14) & ((like < .5) | (grey > 16) | (Y1 < .42 * Y0))) | ((far > 34) & ~((dark > low) & (dark < 1.02) & (np.linalg.norm(T1 - dark[..., None] * T0, axis=-1) < 11)))).astype(np.uint8); obj = cv2.morphologyEx(cv2.morphologyEx(obj, cv2.MORPH_CLOSE, k3), cv2.MORPH_OPEN, k3)
n, lb, st, _ = cv2.connectedComponentsWithStats(1 - obj, connectivity=4); dif = np.bincount(lb.ravel(), np.abs(C - bg).max(-1).ravel(), n) / st[:, 4]
for h in range(1, n):
    if st[h, 4] < 40 or (st[h, 4] < 40000 and dif[h] > (11 if drawn else 4.5)): obj[lb == h] = 1
n, lb, st, _ = cv2.connectedComponentsWithStats(obj); obj = ((st[:, 4] > 60)[lb] & (lb > 0)).astype(np.uint8); solid = obj
for i, c in enumerate(sheet["cells"]):
    f = fixes.get(c["id"], {})
    if "body" in f: cv2.fillPoly(obj, [np.array(f["body"], np.int32)], 1); solid = obj; like[cell(i)] *= 1 - cv2.fillPoly(np.zeros((H, W), np.uint8), [np.array(f["body"], np.int32)], 1)[cell(i)]
    if f.get("solid", 0): like[cell(i)] *= 1 - np.clip((np.abs(C - bg).max(-1)[cell(i)] - 25) / 15, 0, 1) * np.clip(cv2.GaussianBlur(cv2.erode(obj, k3, iterations=3)[cell(i)].astype(np.float64), (0, 0), 1), 0, 1)
if drawn and name[:6] != "people":  # smoke, glow and pale ground around a thing: only what is not background stays
    haze = (like > .5) & (t > .5) & (Y1 > .9 * Y0); _, lb = cv2.connectedComponents((haze | (obj == 0)).astype(np.uint8), connectivity=4); haze &= np.isin(lb, np.unique(lb[(obj == 0) & (cv2.erode(1 - obj, k3, iterations=2) > 0)])) & (obj > 0)
GLASS = np.array([226, 236, 236.]); pre = C * (1 - like[..., None]) + (grey[..., None] + t[..., None] * GLASS) * like[..., None]; pre = np.clip(pre, 0, 255)
shadow = cv2.GaussianBlur(np.where((like > .5) & (obj == 0), np.clip(1 - Y1 / Y0 - .03, 0, 1) * .9, 0), (0, 0), 1.2) * (not name.startswith("people"))

# 3. Edges are a mix of two colors: take both from a little further away and work out the share.
def nearest(m): _, l = cv2.distanceTransformWithLabels(1 - m.astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); idx = np.zeros(l.max() + 1, int); idx[l[m > 0]] = np.flatnonzero(m); return idx[l]
def share(c, f, b): d = f - b; q = (d * d).sum(-1); return np.clip(((c - b) * d).sum(-1) / np.maximum(q, 1), 0, 1), q
core = nearest(cv2.erode(obj, k3, iterations=2)); mix, strong = share(C, C.reshape(-1, 3)[core], bg); soft = np.clip(cv2.GaussianBlur(obj.astype(np.float64), (0, 0), 1) * 1.6 - .5, 0, 1); w = np.clip((np.sqrt(strong) - 40) / 40, 0, 1); a = w * np.minimum(mix, np.clip(soft * 3, 0, 1)) + (1 - w) * soft
fuzzy = (cv2.erode(obj, k3, iterations=4) == 0) & (obj > 0) & (strong > 90 ** 2) & (mix < .93) & (t > .08) & (Y1 > 75) & (like > .1); a = np.where((cv2.erode(obj, k3, iterations=2) > 0) & ~fuzzy, 1, np.where(fuzzy, np.clip(mix * 1.1, 0, 1), np.where(cv2.dilate(obj, k3) > 0, a, 0))); rim = (a < 1) & (a > 0); pre[rim] = pre.reshape(-1, 3)[core][rim]; pre = pre * a[..., None]; a = a + (1 - a) * shadow

if drawn:  # Dark outlines: the strongest color close by tells how much background is mixed into the edge.
    d = np.linalg.norm(C - bg, axis=-1); top = cv2.dilate(np.where(obj > 0, d, 0).astype(np.float32), np.ones((5, 5))); cover = np.clip(d / np.maximum(top, 40), 0, 1)
    edge = (cv2.dilate(obj, k3) > 0) & ((cv2.erode(obj, k3) == 0) | ((cv2.erode(obj, k3, iterations=3) == 0) & (like > .15) & (t > .15)))
    a = np.where(edge, cover, obj)
    if name[:6] != "people": a = np.where(haze, np.minimum(a, 1 - t), a)
    pre = np.where(a[..., None] > 0, np.clip(C - (1 - a[..., None]) * bg, 0, 255 * a[..., None]), 0); a = a + (1 - a) * shadow * (cv2.dilate(obj, k3) == 0) + (1 - a) * shadow * edge

if name.startswith("people"):  # Painted people: gaps between strands of hair are open, and the noise of the jpg along the outlines goes.
    safe = np.zeros((H, W), bool)
    for i, c in enumerate(sheet["cells"]):
        for x, y, w, h in fixes.get(c["id"], {}).get("own", []): safe[y:y + h, x:x + w] = True
    d = np.abs(cv2.medianBlur(C.astype(np.uint8), 3).astype(float) - bg).max(-1); near = (d < 26) & ~safe; n, lb, st, _ = cv2.connectedComponentsWithStats(near.astype(np.uint8), connectivity=4); far = np.linalg.norm(C - bg, axis=-1)
    back = (st[:, 4] >= 14)[lb] & near; body = (~back).astype(np.uint8); n, lb, st, _ = cv2.connectedComponentsWithStats(body); body = ((st[:, 4] > 400)[lb] & (lb > 0)).astype(np.uint8)
    top = cv2.dilate(np.where(body > 0, far, 0).astype(np.float32), np.ones((9, 9))); cover = np.clip((far - 26) / np.maximum(.85 * top - 26, 30), 0, 1)
    edge = (cv2.dilate(1 - body, k3, iterations=3) > 0) & (body > 0) & ~safe; a = np.where(edge, cover, body).astype(float); full = nearest((a > .92) & (body > 0)); col = C.reshape(-1, 3)[full]
    thin = (cv2.morphologyEx(body, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))) == 0); zone = ((cv2.dilate(1 - body, k3, iterations=2) > 0) | thin) & (body > 0) & ~safe; tint = np.clip(t, 0, 1) * np.clip((20 - miss) / 6, 0, 1); a = np.where(zone, np.minimum(a, 1 - np.clip((tint - .3) / .45, 0, 1)), a); full = nearest((a > .92) & (body > 0) & ((tint < .12) | safe)); col = C.reshape(-1, 3)[full]
    un = np.clip((C - (1 - a[..., None]) * bg) / np.maximum(a[..., None], .05), 0, 255); trust = np.clip((a[..., None] - .55) / .4, 0, 1); un = un * trust + col * (1 - trust)
    yu, tu = split(un); q = np.clip((tu * T0).sum(-1) / (T0 * T0).sum(-1), 0, 1) * zone * np.clip((18 - miss) / 6, thin * .7, 1); un = np.clip(un - q[..., None] * (bg - Y0[..., None]) - (q * 60)[..., None], 0, 255); pre = un * a[..., None]

# 4. The magenta parts, with the edge around them worked out the same way.
rest, p, big = pre, np.zeros((H, W)), np.zeros((H, W), bool)
if not plain:
    hsv = cv2.cvtColor(C.astype(np.uint8), cv2.COLOR_RGB2HSV); hue = hsv[..., 0].astype(int) * 2; pink = (hue > 298) & (hue < 340) & (hsv[..., 1] > 85) & (hsv[..., 2] > 55); hot = pink & (hsv[..., 1] > 140)
    for i, c in enumerate(sheet["cells"]):
        if name.startswith("places") and not c["id"].startswith(tuple("place-" + o for o in OWN)) and not c["id"].startswith(OWN): pink[cell(i)] = hot[cell(i)] = False
    n, lb, st, _ = cv2.connectedComponentsWithStats(pink.astype(np.uint8)); big = (np.bincount(lb[hot], minlength=n) > 60)[lb] & (lb > 0)
    M = np.median(C[big & (hsv[..., 2] > 215)], 0); YM, TM = split(M); big = cv2.morphologyEx(big.astype(np.uint8), cv2.MORPH_CLOSE, k3)
    p = np.where(big > 0, np.clip((T1 * TM).sum(-1) / (TM * TM).sum(), 0, 1.12), 0); p = np.minimum(p, Y1 / YM); shine = np.clip(Y1 - p * YM, 0, 255) * (big > 0); inner = cv2.erode(big, k3, iterations=2); inner = np.where(cv2.dilate(inner, k3, iterations=3) > 0, inner, big)
    band = (cv2.dilate(big, k3, iterations=2) > 0) & (inner == 0); i, o = nearest(inner), nearest(cv2.dilate(big, k3, iterations=4) == 0); q, strong = share(C, C.reshape(-1, 3)[i], C.reshape(-1, 3)[o]); q = np.clip((q - .5) * 1.7 + .5, 0, 1); band &= strong > 900
    rest = np.where(big[..., None] > 0, shine[..., None], pre); a = np.where(big > 0, 1, a); w = q[..., None]
    rest[band] = (w * shine.reshape(-1)[i][..., None] + (1 - w) * pre.reshape(-1, 3)[o])[band]; p = np.where(band, q * p.reshape(-1)[i], p); a = np.where(band, q + (1 - q) * a.reshape(-1)[o], a); big = big > 0
    _, TR = split(rest); q = (TR @ TM) / (TM @ TM); glow = (cv2.dilate(big.astype(np.uint8), k3, iterations=7) > 0) & (q > .04) & (np.linalg.norm(TR - q[..., None] * TM, axis=-1) < 22 * q + 5); rest[glow] -= (q[..., None] * M)[glow]; rest = np.clip(rest, 0, 255); p = np.where(glow, np.minimum(p + q, 1.12), p)  # its reflection next to it
    for i, c in enumerate(sheet["cells"]):  # a part that should have been magenta: named by its color
        f = fixes.get(c["id"], {}); k = f.get("tint") or f.get("hue")
        if not k: continue
        s = cell(i); yk, tk = split(np.array(k, float)); size = np.linalg.norm(T1[s], axis=-1); on = solid[s] > 0
        if "tint" in f: m = np.clip((17 - np.linalg.norm(T1[s] - tk * np.clip(Y1[s] / yk, 0, 1.1)[..., None], axis=-1)) / 5, 0, 1) * (Y1[s] > 88)
        else: m = np.clip((T1[s] @ tk / (size * np.linalg.norm(tk) + 1) - .9) / .05, 0, 1) * np.clip((size - 18) / 10, 0, 1)
        if "in" in f: only = np.zeros((H, W)); [only.__setitem__(np.s_[b:b + h, e:e + w0], 1) for e, b, w0, h in f["in"]]; m = m * only[s]
        m = cv2.GaussianBlur(cv2.morphologyEx(cv2.morphologyEx(m * on, cv2.MORPH_OPEN, k3), cv2.MORPH_CLOSE, np.ones((5, 5))), (0, 0), .8); top = yk if "tint" in f else np.percentile(Y1[s][m > .5], 80); p[s] = np.maximum(p[s] * (1 - m), m * np.clip(Y1[s] / top, 0, 1.1)); rest[s] *= (1 - m)[..., None]
    print("magenta", M.round(), "painted", int(big.sum()))

# 5. Which piece belongs to which place in the grid.
n, lb, st, ce = cv2.connectedComponentsWithStats((solid | big.astype(np.uint8))); cells = [[] for _ in range(COLS * ROWS)]
for i in range(1, n):
    if st[i, 4] > 120: cells[min(ROWS - 1, int(ce[i][1] / H * ROWS)) * COLS + min(COLS - 1, int(ce[i][0] / W * COLS))].append(i)
boxes = []
for q in cells: assert q, "empty place"; boxes.append([min(st[i, 0] for i in q), min(st[i, 1] for i in q), max(st[i, 0] + st[i, 2] for i in q), max(st[i, 1] + st[i, 3] for i in q)])
for i, c in enumerate(sheet["cells"]): boxes[i] = fixes.get(c["id"], {}).get("area") or boxes[i]
items = {}
A = np.zeros((H, W)); keep = np.zeros((H, W))
for i, (x0, y0, x1, y1) in enumerate(boxes):
    c = sheet["cells"][i]
    if fixes.get(c["id"], {}).get("skip"): continue
    right = min([b[0] for j, b in enumerate(boxes) if j // COLS == i // COLS and j > i] + [W]); x0, y0, x1, y1 = max(0, x0 - 5), max(0, y0 - 5), min(x1 + (4 if name.startswith("people") else 42), right - 8, W), min(H, y1 + 9)
    fade = np.ones((y1 - y0, x1 - x0)); m = min(3 if name.startswith("people") else 30, x1 - x0); shade = np.isin(lb[y0:y1, x0:x1], cells[i]); fade[:, -m:] = np.linspace(1, 0, m) ; fade[-6:] *= np.linspace(1, 0, 6)[:, None]; fade[shade] = 1; keep[y0:y1, x0:x1] = np.maximum(keep[y0:y1, x0:x1], fade)
    # The label: the largest painted piece, as a middle and two half sides.
    s = (big[y0:y1, x0:x1] & shade).astype(np.uint8); s = cv2.morphologyEx(s, cv2.MORPH_CLOSE, np.ones((5, 5))); k, l2, s2, _ = cv2.connectedComponentsWithStats(s); it = dict(box=[int(x0), int(y0), int(x1 - x0), int(y1 - y0)])
    if k > 1:
        j = 1 + int(np.argmax(s2[1:, 4])); hull = cv2.convexHull(max(cv2.findContours((l2 == j).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)); x, y, ww, hh = s2[j, :4]
        full = np.array([[x, y], [x + ww, y], [x + ww, y + hh], [x, y + hh]], float); mc = np.flatnonzero((l2[:, x + ww * 2 // 5:x + ww * 3 // 5 + 1] == j).mean(1) > .5); side = [np.flatnonzero((l2[:, x + ww * k // 10:x + ww * (k + 1) // 10] == j).any(1)).mean() for k in (1, 8)]; flat = abs(side[0] - side[1]) < hh * .09 and len(mc) > 0 and mc[-1] - mc[0] < hh * .86 and len(mc) > .9 * (mc[-1] - mc[0]); quad = np.array([[x, mc[0]], [x + ww, mc[0]], [x + ww, mc[-1]], [x, mc[-1]]], float) if flat else full; fill = cv2.contourArea(hull) / (ww * hh)
        if fill < .9 and not flat:  # a slanted side: the four-cornered shape that covers it best
            best = fill
            for e in np.linspace(.01, .12, 45):
                r = cv2.approxPolyDP(hull, e * cv2.arcLength(hull, True), True)
                if len(r) == 4:
                    g = cv2.intersectConvexConvex(r.astype(np.float32), hull.astype(np.float32))[0]; v = g / (cv2.contourArea(r) + cv2.contourArea(hull) - g)
                    if v > best + .03: best = v; quad = r[:, 0].astype(float)
        o = quad[np.argsort(quad[:, 1])]; tl, tr = o[:2][np.argsort(o[:2][:, 0])]; bl, br = o[2:][np.argsort(o[2:][:, 0])]; mid = (tl + tr + bl + br) / 4; u = (tr - tl + br - bl) / 4; v = (bl - tl + br - tr) / 4
        if drawn and abs(v[0]) > max(abs(u[0]), abs(v[1])): u, v = v * np.sign(v[0]), u * (np.sign(u[1]) or 1)
        it["label"] = [round(float(z), 1) for z in (*mid, *u, *v)]
    it.update({k: v for k, v in fixes.get(c["id"], {}).items() if k in ("label", "twin", "tag")}); it = {k: v for k, v in it.items() if v} | ({"sex": c["sex"]} if "sex" in c else {}); items[c["id"]] = it
a *= keep; rest *= keep[..., None]; p *= keep
rgb = np.where(a[..., None] > .004, rest / np.maximum(a[..., None], .004), 0); os.makedirs(f"{root}/src/game/render/pictures", exist_ok=True)
Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).round().astype(np.uint8), "RGBA").save(f"{root}/src/game/render/pictures/{name}.webp", quality=90, alpha_quality=95, method=6)
if not plain: Image.fromarray(np.clip(p / 1.12 * 255, 0, 255).round().astype(np.uint8)).convert("RGB").save(f"{root}/src/game/render/pictures/{name}-paint.webp", quality=92, method=6)
json.dump(items, open(f"{root}/src/game/render/pictures/{name}.json", "w"), separators=(",", ":")); print(len(items), "pictures,", [os.path.getsize(f"{root}/src/game/render/pictures/{name}{x}.webp") // 1024 for x in (("",) if plain else ("", "-paint"))], "KB", "" if plain else f"without label: {[k for k, v in items.items() if 'label' not in v]}")
