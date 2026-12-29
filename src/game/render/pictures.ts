import type { Dress } from "./products3d";
import { contrast, drawMark, ink, lookKey, type Look } from "./logo";
/** Product pictures made in Gemini. Each sheet is cut by art/cut.py into a picture and a "paint" layer: where the paint is, the brand's color, logo and name are printed, with the light and shade of the picture. */
interface Item { box: number[]; label?: number[]; twin?: number[]; tag?: number[]; sex?: string }
const data = import.meta.glob<Record<string, Item>>("./pictures/*.json", { eager: true, import: "default" }), files = import.meta.glob<string>("./pictures/*.webp", { eager: true, query: "?url", import: "default" });
const where = new Map<string, { sheet: string; it: Item }>(); for (const [path, items] of Object.entries(data)) for (const [id, it] of Object.entries(items)) where.set(id, { sheet: path.slice(0, -5), it });
export const hasPicture = (cat: string, model = 0) => where.has(`${cat}-${model + 1}`);
/** Any picture by its own id: person-…, character-…, place-… */
export const hasArt = (id: string) => where.has(id);
/** Everybody there is a portrait of. */
export const portraits: { id: string; sex: string }[] = [...where].filter(([id]) => id.startsWith("person-")).map(([id, { it }]) => ({ id, sex: it.sex ?? "f" }));
const loaded = new Map<string, Promise<HTMLImageElement>>();
const load = (u: string) => { let p = loaded.get(u); if (!p) { p = new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { loaded.delete(u); no(new Error("picture missing")); }; i.src = u; }); loaded.set(u, p); } return p; };

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const hex = (c: number[]) => "#" + c.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join(""); const mix = (a: string, b: string, t: number) => { const y = rgb(b); return hex(rgb(a).map((x, i) => x + (y[i] - x) * t)); };
/** The look decides how the label is printed. The brand's first color leads, the second makes the stripe, the dots and the logo. */
interface Print { base: string; ink: string; /** the logo: rim, shape and letter */ logo: [string, string, string]; panel?: string; line?: string; dots?: string; stripe?: string }
function print(b: Look, style: string): Print {
  const s = b.second, on = (c: string) => (contrast(c, b.color) > 2.5 ? b.color : ink(c));
  if (style === "elegant") { const base = mix(b.color, "#0d0f14", .62); let line = s ?? "#e6c67a"; for (let i = 0; i < 9 && contrast(line, base) < 5; i++) line = mix(line, "#ffffff", .18); return { base, ink: line, logo: [line, base, line], line }; }
  if (style === "natural") { const dark = mix(b.color, "#1d1a14", .35); return { base: b.color, ink: dark, logo: s ? [s, dark, "#efe0c4"] : [dark, dark, "#efe0c4"], panel: "#efe0c4", stripe: s }; }
  const i = ink(b.color), plain: Print = { base: b.color, ink: i, logo: s ? [i, s, on(s)] : [i, i, b.color], stripe: s };
  return style === "playful" ? { ...plain, dots: s ? mix(b.color, s, .62) : mix(b.color, i === "#ffffff" ? "#ffffff" : "#1c2a30", .2) } : plain;
}
const font = (px: number) => `800 ${px}px "Archivo Variable", Archivo, Arial, sans-serif`;
function mark(c: CanvasRenderingContext2D, b: Look, x: number, y: number, r: number, [rim, fill, on]: Print["logo"]) { c.save(); c.translate(x - r, y - r); c.scale(r / 50, r / 50); drawMark(c, b, rim, fill, on); c.restore(); }
function text(c: CanvasRenderingContext2D, t: string, x: number, y: number, wide: number, max: number, halo?: string) { let px = max; c.font = font(px); const w = c.measureText(t).width; if (w > wide) px = Math.max(1, px * wide / w); c.font = font(px); c.textAlign = "center"; c.textBaseline = "middle"; if (halo) { c.strokeStyle = halo; c.lineWidth = px * .3; c.lineJoin = "round"; c.strokeText(t, x, y + px * .06); } c.fillText(t, x, y + px * .06); return px; }
/** Logo and name inside a label of w by h (half sizes), middle at 0, 0. */
function label(c: CanvasRenderingContext2D, b: Look, w: number, h: number, p: Print) {
  if (p.panel) { c.fillStyle = p.panel; const m = Math.min(w, h) * .2; c.beginPath(); c.roundRect(-w + m, -h + m, 2 * (w - m), 2 * (h - m), 5); c.fill(); w -= m; h -= m; }
  if (p.line) { c.strokeStyle = p.line; c.lineWidth = 1.6; const m = Math.min(w, h) * .14; c.strokeRect(-w + m, -h + m, 2 * (w - m), 2 * (h - m)); w -= m; h -= m; }
  if (p.stripe) { const y = h * .7, t = h * (p.panel ? .16 : .2), over = p.panel ? 1 : 1.3; if (contrast(p.stripe, p.panel ?? p.base) < 1.35) { c.fillStyle = p.ink; c.fillRect(-w * over, y - t * .28, 2 * w * over, t * 1.56); } c.fillStyle = p.stripe; c.fillRect(-w * over, y, 2 * w * over, t); c.translate(0, -h * .17); h *= .8; }
  c.fillStyle = p.ink; const halo = p.dots ? p.base : undefined; const words = b.name.trim().split(/\s+/); const cut = Math.ceil(words.length / 2) - (words[Math.ceil(words.length / 2) - 1] === "&" ? 1 : 0); const lines = cut > 0 && words.length > 1 && b.name.length > 7 ? [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] : [b.name];
  if (h > w * .62) { // tall: logo above the name
    const r = Math.min(w * .52, h * .4), up = Math.min(h * .3, r * .85); mark(c, b, 0, -up, r, p.logo); c.fillStyle = p.ink; const top = -up + r, room = h * .92 - top, each = Math.min(room / lines.length, w * .5); lines.forEach((l, i) => text(c, l, 0, top + each * (i + .5) + Math.max(0, (room - each * lines.length) * .3), w * 1.72, each * .86, halo));
  } else { // wide: logo beside the name
    const r = Math.min(h * .68, w * .3); c.font = font(20); const t = Math.max(...lines.map((l) => c.measureText(l).width)) / 20; const room = 1.8 * w - 2 * r - r * .4; const px = Math.min(room / t, h * (lines.length > 1 ? .72 : .95)); const all = 2 * r + r * .4 + t * px; mark(c, b, -all / 2 + r, 0, r, p.logo); c.fillStyle = p.ink; lines.forEach((l, i) => text(c, l, all / 2 - t * px / 2, (i - (lines.length - 1) / 2) * px * 1.02, t * px + 1, px, halo));
  }
}
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true })!; };
const Z = 1.6; // drawn larger than the sheet, so the print is sharp
/** One picture cut from its sheet, with the brand printed where the paint is. Without a brand the parts stay plain grey. */
async function dress(id: string, b: Look | undefined, style: string) {
  const { sheet, it } = where.get(id)!; const [img, paint] = await Promise.all([load(files[sheet + ".webp"]), files[sheet + "-paint.webp"] ? load(files[sheet + "-paint.webp"]) : undefined, document.fonts?.load(font(20)).catch(() => 0)]) as [HTMLImageElement, HTMLImageElement | undefined, unknown];
  const [x, y, w, h] = it.box, W = Math.round(w * Z), H = Math.round(h * Z), p = b ? print(b, style) : { base: "#9aa7ad" } as Print; const cut = (i: HTMLImageElement) => { const c = canvas(W, H); c.imageSmoothingQuality = "high"; c.drawImage(i, x, y, w, h, 0, 0, W, H); return c; };
  const a = cut(img); if (!paint) return { a, W, H };
  const A = a.getImageData(0, 0, W, H), P = cut(paint).getImageData(0, 0, W, H).data;
  const l = canvas(W, H); l.fillStyle = p.base; l.fillRect(0, 0, W, H); if (p.dots) { l.fillStyle = p.dots; for (let j = 0; j * 17 < H; j++) for (let i = 0; i * 17 < W; i++) { l.beginPath(); l.arc(i * 17 + (j % 2) * 8.5, j * 17, 3.6, 0, 7); l.fill(); } }
  if (b) for (const q of [it.label, it.twin]) if (q) { const [mx, my, ux, uy, vx, vy] = q.map((n) => n * Z), hw = Math.hypot(ux, uy), hh = Math.hypot(vx, vy); l.save(); l.transform(ux / hw, uy / hw, vx / hh, vy / hh, mx, my); label(l, b, hw, hh, p); l.restore(); }
  const L = l.getImageData(0, 0, W, H).data, D = A.data; for (let i = 0; i < D.length; i += 4) { const q = P[i] / 255 * 1.12; if (q < .012) continue; const al = D[i + 3] / 255, out = Math.max(al, Math.min(1, q)); for (let k = 0; k < 3; k++) D[i + k] = Math.min(255, (D[i + k] * al + L[i + k] * q) / out); D[i + 3] = out * 255; } a.putImageData(A, 0, 0);
  if (b && it.tag) { const [tx, ty, r] = it.tag.map((n) => n * Z); a.save(); a.shadowColor = "rgba(20,20,20,.35)"; a.shadowBlur = 5; a.shadowOffsetY = 2; a.fillStyle = p.panel ?? "#fffdf8"; a.beginPath(); a.arc(tx, ty, r, 0, 7); a.fill(); a.restore(); mark(a, b, tx, ty, r * .78, p.line ? [p.line, p.base, p.line] : [b.second && contrast(b.second, p.panel ?? "#fffdf8") > 1.3 ? b.second : b.color, b.color, ink(b.color)]); }
  return { a, W, H };
}
export async function picture(cat: string, model: number, b: Look, o: Partial<Dress> & { format?: number }): Promise<string> {
  const { a, W, H } = await dress(`${cat}-${model + 1}`, b, o.style ?? "clean");
  if (o.extras?.length) { const r = 17 * Z, sx = Math.min(W - r - 2, W * .8), sy = r + 3; a.save(); a.shadowColor = "rgba(20,20,20,.3)"; a.shadowBlur = 5; a.shadowOffsetY = 2; a.fillStyle = "#ffcf3f"; a.beginPath(); for (let i = 0; i < 24; i++) { const q = i / 24 * Math.PI * 2, d = i % 2 ? r * .86 : r; a.lineTo(sx + Math.cos(q) * d, sy + Math.sin(q) * d); } a.fill(); a.restore(); a.fillStyle = "#1c2a30"; a.font = font(r * .95); a.textAlign = "center"; a.textBaseline = "middle"; a.fillText("+" + o.extras.length, sx - 1, sy + r * .06); }
  // Every picture in the same frame; small and large sizes fill less or more of it.
  const f = [1.24, 1.02, .9][o.format ?? 1], fh = Math.round(262 * Z * f), fw = Math.round(Math.max(262 * Z * f, W)); const c = canvas(fw, Math.max(fh, H)); c.drawImage(a.canvas, (fw - W) / 2 + Math.min(W * .05, 10), (Math.max(fh, H) - H) * (H > fh * .8 ? .5 : .62)); return c.canvas.toDataURL("image/webp", .92);
}
/** Kept once made: these look the same every time. */
const made = new Map<string, Promise<string>>();
const once = (key: string, make: () => Promise<string>) => { let p = made.get(key); if (!p) { p = make().catch((e) => { made.delete(key); throw e; }); made.set(key, p); } return p; };
/** Head and shoulders on one plain pale ground, square. */
export const portrait = (id: string): Promise<string> => once(id, async () => {
  const { sheet, it } = where.get(id)!, img = await load(files[sheet + ".webp"]), [x, y, w, h] = it.box, S = 240, c = canvas(S, S); const g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, "#eaf2ef"); g.addColorStop(1, "#d3e3de"); c.fillStyle = g; c.fillRect(0, 0, S, S);
  const k = S * .93 / h; c.imageSmoothingQuality = "high"; c.drawImage(img, x, y, w, h, (S - w * k) / 2, S - h * k + 3, w * k, h * k); return c.canvas.toDataURL("image/webp", .9);
});
/** A character or star that can lend its name to a product. */
export const star = (id: string): Promise<string> => once(id, async () => {
  const { sheet, it } = where.get(id)!, img = await load(files[sheet + ".webp"]), [x, y, w, h] = it.box, S = 280, k = Math.min(S / w, S / h), c = canvas(S, S); c.imageSmoothingQuality = "high"; c.drawImage(img, x, y, w, h, (S - w * k) / 2, S - h * k, w * k, h * k); return c.canvas.toDataURL("image/webp", .9);
});
/** A building, shop, city, medium, material or event. Your own buildings carry the brand. */
export const place = (id: string, b?: Look): Promise<string> => once(b ? id + lookKey(b) : id, async () => {
  const { a, W, H } = await dress(id, b, "clean"), S = 380, k = Math.min(S / W, S / H), c = canvas(S, S); c.imageSmoothingQuality = "high"; c.drawImage(a.canvas, (S - W * k) / 2, (S - H * k) * .7, W * k, H * k); return c.canvas.toDataURL("image/webp", .9);
});
