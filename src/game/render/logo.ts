import * as THREE from "three";
import type { BrandMark } from "../sim/data";
/** Brand marks on a 100×100 field, shared by the interface (SVG) and the shop signs (canvas). */
export const MARK_PATH: Record<BrandMark, string> = {
  circle: "M50 6a44 44 0 1 0 0 88a44 44 0 1 0 0-88Z", square: "M22 8h56a14 14 0 0 1 14 14v56a14 14 0 0 1-14 14H22A14 14 0 0 1 8 78V22A14 14 0 0 1 22 8Z",
  diamond: "M50 3 97 50 50 97 3 50Z", shield: "M50 4 90 16v34c0 24-16 38-40 46C26 88 10 74 10 50V16Z", leaf: "M92 8C40 6 8 28 8 66c0 10 3 18 8 26 38 8 78-18 76-84Z",
  star: "M50 3 63 34l34 3-26 22 8 34-29-18-29 18 8-34L3 37l34-3Z", bolt: "M58 2 14 58h28L34 98l52-60H56Z", drop: "M50 3C66 28 84 44 84 64a34 34 0 0 1-68 0C16 44 34 28 50 3Z",
};
export const ink = (hex: string) => { const c = new THREE.Color(hex); return .299 * c.r + .587 * c.g + .114 * c.b > .42 ? "#1c2a30" : "#ffffff"; };
export interface Look { name: string; color: string; mark: BrandMark }
const cache = new Map<string, THREE.CanvasTexture>();
function tex(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  let t = cache.get(key); if (t) return t; const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cache.set(key, t); return t;
}
const font = (px: number) => `800 ${px}px "Archivo Variable", Archivo, Arial, sans-serif`;
/** Just the mark, in its color, with the initial inside. */
export const markTexture = (b: Look) => tex(`m|${b.name[0]}|${b.color}|${b.mark}`, 256, 256, (c) => { c.scale(2.56, 2.56); c.fillStyle = "#fff"; const p = new Path2D(MARK_PATH[b.mark]); c.lineWidth = 7; c.strokeStyle = "#fff"; c.lineJoin = "round"; c.stroke(p); c.fillStyle = b.color; c.fill(p); c.fillStyle = ink(b.color); c.font = font(46); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(b.name[0].toUpperCase(), 50, b.mark === "drop" ? 62 : 52); });
/** A shop sign: colored board with the name. ratio = width / height. */
export const signTexture = (name: string, color: string, ratio = 4, bg: string | null = null) => tex(`s|${name}|${color}|${ratio}|${bg}`, 512, Math.round(512 / ratio), (c) => {
  const h = Math.round(512 / ratio); c.fillStyle = bg ?? color; c.fillRect(0, 0, 512, h); c.fillStyle = bg ? color : ink(color); let px = h * .62; c.font = font(px); while (c.measureText(name).width > 470 && px > 10) { px -= 2; c.font = font(px); } c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(name, 256, h * .54); });
/** A billboard-sized poster: mark and name. */
export const posterTexture = (b: Look) => tex(`p|${b.name}|${b.color}|${b.mark}`, 512, 288, (c) => { c.fillStyle = b.color; c.fillRect(0, 0, 512, 288); c.save(); c.translate(181, 26); c.scale(1.5, 1.5); c.fillStyle = "#fff"; c.fill(new Path2D(MARK_PATH[b.mark])); c.fillStyle = b.color; c.font = font(46); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(b.name[0].toUpperCase(), 50, 53); c.restore(); c.fillStyle = ink(b.color); let px = 56; c.font = font(px); while (c.measureText(b.name).width > 470) { px -= 2; c.font = font(px); } c.textAlign = "center"; c.fillText(b.name, 256, 246); });
