"""Cuts one Gemini sheet into game pictures.   python3 art/cut.py <sheet name> <image file>   (needs numpy, pillow, opencv-python-headless)

The turquoise background is taken out, so glass becomes see-through and shadows stay soft.
The magenta parts leave the picture and become a second, grey "paint" image: the game fills it
with the brand's color and logo, with the original light and shade.
Result, all in src/game/render/pictures: <sheet>.webp, <sheet>-paint.webp and <sheet>.json (where each picture and its label is)
"""
import json, os, sys
import cv2, numpy as np
from PIL import Image

name, file = sys.argv[1], sys.argv[2]; root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = json.load(open(f"{root}/art/pictures.json")); sheet = next(s for s in spec["sheets"] if s["file"] == name); fixes = json.load(open(f"{root}/art/fixes.json")).get(name, {})
C = np.asarray(Image.open(file).convert("RGB")).astype(np.float64); H, W, _ = C.shape; R, G, B = C[..., 0], C[..., 1], C[..., 2]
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
n, lb, st, _ = cv2.connectedComponentsWithStats(1 - obj, connectivity=4); dif = np.bincount(lb.ravel(), np.abs(C - bg).max(-1).ravel(), n) / st[:, 4]
for h in range(1, n):
    if st[h, 4] < 40 or (st[h, 4] < 40000 and dif[h] > 4.5): obj[lb == h] = 1
n, lb, st, _ = cv2.connectedComponentsWithStats(obj); obj = ((st[:, 4] > 60)[lb] & (lb > 0)).astype(np.uint8); solid = obj
GLASS = np.array([226, 236, 236.]); pre = C * (1 - like[..., None]) + (grey[..., None] + t[..., None] * GLASS) * like[..., None]; pre = np.clip(pre, 0, 255)
shadow = cv2.GaussianBlur(np.where((like > .5) & (obj == 0), np.clip(1 - Y1 / Y0 - .03, 0, 1) * .9, 0), (0, 0), 1.2)

# 3. Edges are a mix of two colors: take both from a little further away and work out the share.
def nearest(m): _, l = cv2.distanceTransformWithLabels(1 - m.astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); idx = np.zeros(l.max() + 1, int); idx[l[m > 0]] = np.flatnonzero(m); return idx[l]
def share(c, f, b): d = f - b; q = (d * d).sum(-1); return np.clip(((c - b) * d).sum(-1) / np.maximum(q, 1), 0, 1), q
core = nearest(cv2.erode(obj, k3, iterations=2)); mix, strong = share(C, C.reshape(-1, 3)[core], bg); soft = np.clip(cv2.GaussianBlur(obj.astype(np.float64), (0, 0), 1) * 1.6 - .5, 0, 1); w = np.clip((np.sqrt(strong) - 40) / 40, 0, 1); a = w * np.minimum(mix, np.clip(soft * 3, 0, 1)) + (1 - w) * soft
fuzzy = (cv2.erode(obj, k3, iterations=4) == 0) & (obj > 0) & (strong > 90 ** 2) & (mix < .93) & (t > .08) & (Y1 > 75) & (like > .1); a = np.where((cv2.erode(obj, k3, iterations=2) > 0) & ~fuzzy, 1, np.where(fuzzy, np.clip(mix * 1.1, 0, 1), np.where(cv2.dilate(obj, k3) > 0, a, 0))); rim = (a < 1) & (a > 0); pre[rim] = pre.reshape(-1, 3)[core][rim]; pre = pre * a[..., None]; a = a + (1 - a) * shadow

# 4. The magenta parts, with the edge around them worked out the same way.
hsv = cv2.cvtColor(C.astype(np.uint8), cv2.COLOR_RGB2HSV); hue = hsv[..., 0].astype(int) * 2; pink = (hue > 298) & (hue < 340) & (hsv[..., 1] > 85) & (hsv[..., 2] > 55); hot = pink & (hsv[..., 1] > 140)
n, lb, st, _ = cv2.connectedComponentsWithStats(pink.astype(np.uint8)); big = (np.bincount(lb[hot], minlength=n) > 60)[lb] & (lb > 0)
M = np.median(C[big & (hsv[..., 2] > 215)], 0); YM, TM = split(M); big = cv2.morphologyEx(big.astype(np.uint8), cv2.MORPH_CLOSE, k3)
p = np.where(big > 0, np.clip((T1 * TM).sum(-1) / (TM * TM).sum(), 0, 1.12), 0); p = np.minimum(p, Y1 / YM); shine = np.clip(Y1 - p * YM, 0, 255) * (big > 0); inner = cv2.erode(big, k3, iterations=2); inner = np.where(cv2.dilate(inner, k3, iterations=3) > 0, inner, big)
band = (cv2.dilate(big, k3, iterations=2) > 0) & (inner == 0); i, o = nearest(inner), nearest(cv2.dilate(big, k3, iterations=4) == 0); q, strong = share(C, C.reshape(-1, 3)[i], C.reshape(-1, 3)[o]); q = np.clip((q - .5) * 1.7 + .5, 0, 1); band &= strong > 900
rest = np.where(big[..., None] > 0, shine[..., None], pre); a = np.where(big > 0, 1, a); w = q[..., None]
rest[band] = (w * shine.reshape(-1)[i][..., None] + (1 - w) * pre.reshape(-1, 3)[o])[band]; p = np.where(band, q * p.reshape(-1)[i], p); a = np.where(band, q + (1 - q) * a.reshape(-1)[o], a); big = big > 0
_, TR = split(rest); q = (TR @ TM) / (TM @ TM); glow = (cv2.dilate(big.astype(np.uint8), k3, iterations=7) > 0) & (q > .04) & (np.linalg.norm(TR - q[..., None] * TM, axis=-1) < 22 * q + 5); rest[glow] -= (q[..., None] * M)[glow]; rest = np.clip(rest, 0, 255); p = np.where(glow, np.minimum(p + q, 1.12), p)  # its reflection next to it
for i, c in enumerate(sheet["cells"]):  # a part that should have been magenta: named by its color
    k = fixes.get(c["id"], {}).get("tint")
    if not k: continue
    y, x = np.mgrid[i // 10 * H // 5:(i // 10 + 1) * H // 5, i % 10 * W // 10:(i % 10 + 1) * W // 10]; yk, tk = split(np.array(k, float)); m = np.clip((17 - np.linalg.norm(T1[y, x] - tk * np.clip(Y1[y, x] / yk, 0, 1.1)[..., None], axis=-1)) / 5, 0, 1) * (Y1[y, x] > 88) * (solid[y, x] > 0)
    m = cv2.GaussianBlur(cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, k3), cv2.MORPH_CLOSE, np.ones((5, 5))), (0, 0), .8); p[y, x] = m * np.clip(Y1[y, x] / yk, 0, 1.1); rest[y, x] *= (1 - m)[..., None]
print("magenta", M.round(), "painted", int(big.sum()))

# 5. Which piece belongs to which place in the grid.
n, lb, st, ce = cv2.connectedComponentsWithStats((solid | big.astype(np.uint8))); cells = [[] for _ in range(50)]
for i in range(1, n):
    if st[i, 4] > 120: cells[min(4, int(ce[i][1] / H * 5)) * 10 + min(9, int(ce[i][0] / W * 10))].append(i)
boxes = []
for q in cells: assert q, "empty place"; boxes.append([min(st[i, 0] for i in q), min(st[i, 1] for i in q), max(st[i, 0] + st[i, 2] for i in q), max(st[i, 1] + st[i, 3] for i in q)])
items = {}
A = np.zeros((H, W)); keep = np.zeros((H, W))
for i, (x0, y0, x1, y1) in enumerate(boxes):
    c = sheet["cells"][i]; right = min([b[0] for j, b in enumerate(boxes) if j // 10 == i // 10 and j > i] + [W]); x0, y0, x1, y1 = max(0, x0 - 5), max(0, y0 - 5), min(x1 + 42, right - 8, W), min(H, y1 + 9)
    fade = np.ones((y1 - y0, x1 - x0)); m = min(30, x1 - x0); shade = np.isin(lb[y0:y1, x0:x1], cells[i]); fade[:, -m:] = np.linspace(1, 0, m) ; fade[-6:] *= np.linspace(1, 0, 6)[:, None]; fade[shade] = 1; keep[y0:y1, x0:x1] = np.maximum(keep[y0:y1, x0:x1], fade)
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
        it["label"] = [round(float(z), 1) for z in (*mid, *u, *v)]
    it.update({k: v for k, v in fixes.get(c["id"], {}).items() if k != "tint"}); it = {k: v for k, v in it.items() if v}; items[c["id"]] = it
a *= keep; rest *= keep[..., None]; p *= keep
rgb = np.where(a[..., None] > .004, rest / np.maximum(a[..., None], .004), 0); os.makedirs(f"{root}/src/game/render/pictures", exist_ok=True)
Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).round().astype(np.uint8), "RGBA").save(f"{root}/src/game/render/pictures/{name}.webp", quality=90, alpha_quality=95, method=6)
Image.fromarray(np.clip(p / 1.12 * 255, 0, 255).round().astype(np.uint8)).convert("RGB").save(f"{root}/src/game/render/pictures/{name}-paint.webp", quality=92, method=6)
json.dump(items, open(f"{root}/src/game/render/pictures/{name}.json", "w"), separators=(",", ":")); print(len(items), "pictures,", [os.path.getsize(f"{root}/src/game/render/pictures/{name}{x}.webp") // 1024 for x in ("", "-paint")], "KB, without label:", [k for k, v in items.items() if "label" not in v])
