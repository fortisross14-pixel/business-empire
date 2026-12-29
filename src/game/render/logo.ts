import * as THREE from "three";
import type { BrandMark } from "../sim/data";
/** Brand marks on a 100×100 field, shared by the interface (SVG) and the shop signs (canvas). */
export const MARK_PATH: Record<BrandMark, string> = {
  circle: "M50 6a44 44 0 1 0 0 88a44 44 0 1 0 0-88Z", square: "M22 8h56a14 14 0 0 1 14 14v56a14 14 0 0 1-14 14H22A14 14 0 0 1 8 78V22A14 14 0 0 1 22 8Z",
  diamond: "M50 3 97 50 50 97 3 50Z", shield: "M50 4 90 16v34c0 24-16 38-40 46C26 88 10 74 10 50V16Z", leaf: "M92 8C40 6 8 28 8 66c0 10 3 18 8 26 38 8 78-18 76-84Z",
  star: "M50 3 63 34l34 3-26 22 8 34-29-18-29 18 8-34L3 37l34-3Z", bolt: "M58 2 14 58h28L34 98l52-60H56Z", drop: "M50 3C66 28 84 44 84 64a34 34 0 0 1-68 0C16 44 34 28 50 3Z",
};
export const ink = (hex: string) => { const c = new THREE.Color(hex); return .299 * c.r + .587 * c.g + .114 * c.b > .42 ? "#1c2a30" : "#ffffff"; };
export interface Look { name: string; color: string; second?: string; mark: BrandMark }
export const lookKey = (b: Look) => `${b.name}|${b.color}|${b.second ?? ""}|${b.mark}`;
/** How far apart two colors are in lightness: 1 = the same, 21 = black on white. */
export const contrast = (a: string, b: string) => { const l = [a, b].map((h) => { const c = new THREE.Color(h); return .2126 * c.r + .7152 * c.g + .0722 * c.b + .05; }).sort((x, y) => y - x); return l[0] / l[1]; };
/** How much of the logo the inner shape fills; the rest is the rim in the second color. */
export const INNER: Record<BrandMark, number> = { circle: .78, square: .78, diamond: .74, shield: .76, leaf: .76, star: .68, bolt: .66, drop: .74 };
/** A two-color logo on a 100 x 100 field. */
export function drawMark(c: CanvasRenderingContext2D, b: Look, rim: string, fill: string, on: string) {
  const p = new Path2D(MARK_PATH[b.mark]), k = INNER[b.mark], cy = b.mark === "drop" ? 60 : b.mark === "star" ? 53 : 50; c.fillStyle = rim; c.fill(p); c.save(); c.translate(50, cy); c.scale(k, k); c.translate(-50, -cy); c.fillStyle = fill; c.fill(p); c.restore();
  c.fillStyle = on; c.font = font(b.mark === "star" || b.mark === "bolt" ? 32 : 42); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText((b.name[0] ?? "").toUpperCase(), 50, b.mark === "drop" ? 63 : 53);
}
const cache = new Map<string, THREE.CanvasTexture>();
function tex(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  let t = cache.get(key); if (t) return t; const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cache.set(key, t); return t;
}
const font = (px: number) => `800 ${px}px "Archivo Variable", Archivo, Arial, sans-serif`;
/** Just the mark, in its color, with the initial inside. */
export const markTexture = (b: Look) => tex(`m|${b.name[0]}|${b.color}|${b.second}|${b.mark}`, 256, 256, (c) => { c.scale(2.56, 2.56); c.fillStyle = "#fff"; const p = new Path2D(MARK_PATH[b.mark]); c.lineWidth = 7; c.strokeStyle = "#fff"; c.lineJoin = "round"; c.stroke(p); drawMark(c, b, b.second ?? b.color, b.color, ink(b.color)); });
/** A brand's sign: its name on its color, with a stripe in the second one. */
export const brandSign = (b: Look, ratio = 4) => (b.second ? tex(`b|${lookKey(b)}|${ratio}`, 512, Math.round(512 / ratio), (c) => { const h = Math.round(512 / ratio), s = Math.round(h * .16); c.fillStyle = b.color; c.fillRect(0, 0, 512, h); c.fillStyle = b.second!; c.fillRect(0, h - s, 512, s); c.fillStyle = ink(b.color); let px = (h - s) * .68; c.font = font(px); while (c.measureText(b.name).width > 470 && px > 10) { px -= 2; c.font = font(px); } c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(b.name, 256, (h - s) * .54); }) : signTexture(b.name, b.color, ratio));
/** A shop sign: colored board with the name. ratio = width / height. */
export const signTexture = (name: string, color: string, ratio = 4, bg: string | null = null) => tex(`s|${name}|${color}|${ratio}|${bg}`, 512, Math.round(512 / ratio), (c) => {
  const h = Math.round(512 / ratio); c.fillStyle = bg ?? color; c.fillRect(0, 0, 512, h); c.fillStyle = bg ? color : ink(color); let px = h * .62; c.font = font(px); while (c.measureText(name).width > 470 && px > 10) { px -= 2; c.font = font(px); } c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(name, 256, h * .54); });
/** A billboard-sized poster: mark and name. */
export const posterTexture = (b: Look) => tex(`p|${lookKey(b)}`, 512, 288, (c) => { c.fillStyle = b.color; c.fillRect(0, 0, 512, 288); c.save(); c.translate(181, 26); c.scale(1.5, 1.5); drawMark(c, b, "#ffffff", b.second ?? "#ffffff", !b.second || contrast(b.second, b.color) > 2.5 ? b.color : ink(b.second)); c.restore(); if (b.second) { c.fillStyle = b.second; c.fillRect(0, 274, 512, 14); } c.fillStyle = ink(b.color); let px = 56; c.font = font(px); while (c.measureText(b.name).width > 470) { px -= 2; c.font = font(px); } c.textAlign = "center"; c.fillText(b.name, 256, 246); });
