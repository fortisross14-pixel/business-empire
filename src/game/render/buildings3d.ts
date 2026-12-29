import * as THREE from "three";
import { Kit, rng, shade } from "./kit";
import { brandSign, markTexture, posterTexture, signTexture, type Look } from "./logo";
import type { IndustryId, ParkKind } from "../sim/data";
/** The company's own buildings. Each fits a 11 × 9 plot, front at +z. */
const WALL = "#f3efe6", STEEL = "#8b979c", DARK = "#33434c", PAVE = "#d9d6cc";
const pad = (k: Kit) => { k.box(11, .1, 9, "#82ad69", 0, 0, 0, { low: .8 }); };
function floors(k: Kit, w: number, d: number, n: number, x: number, z: number, o: { wall?: string; cols?: number; y?: number; h?: number; band?: string } = {}) {
  const h = o.h ?? .8, y = o.y ?? .1; k.box(w, h * n, d, o.wall ?? WALL, x, y, z, { low: .8 });
  const c = o.cols ?? Math.max(2, Math.round(w / .8)), cd = Math.max(2, Math.round(d / .8));
  for (const [f, W, D, n2] of [["front", w, d / 2, c], ["back", w, d / 2, c], ["left", d, w / 2, cd], ["right", d, w / 2, cd]] as const) k.windows(f, W * .94, h * n * .96, n2, n, { x, y: y + .02, z, off: D, ww: .72, wh: .58, frame: null, lit: .12, seed: n });
  for (let i = 1; i < n; i++) k.box(w + .07, .07, d + .07, o.band ?? "#ffffff", x, y + h * i - .035, z, { low: 1 });
  k.box(w + .12, .12, d + .12, o.band ?? "#ffffff", x, y + h * n, z, { low: 1, top: "#c6c9c4" }); return y + h * n + .12;
}
const roofBits = (k: Kit, x: number, y: number, z: number) => { k.box(.7, .34, .6, "#b8c0c1", x - .6, y, z); k.cyl(.18, .18, .1, STEEL, x - .6, y + .34, z, 10); k.box(.5, .25, .5, "#a5afb2", x + .5, y, z - .3); };
const solar = (k: Kit, x: number, y: number, z: number, n: number) => { for (let i = 0; i < n; i++) k.quad([x + i * .72 - .3, y + .05, z + .25], [x + i * .72 + .3, y + .05, z + .25], [x + i * .72 + .3, y + .3, z - .25], [x + i * .72 - .3, y + .3, z - .25], "#2f5b8c", .8, true); };
function garden(k: Kit, seed: number, n = 5) { const r = rng(seed); for (let i = 0; i < n; i++) { const side = r() < .5 ? -1 : 1; const x = side * (4.6 + r() * .5), z = -3.6 + r() * 7; r() < .7 ? k.tree(x, z, .8 + r() * .4, r() < .2 ? "#d98fa8" : "#5d9f4c", .1) : k.pine(x, z, .9 + r() * .5, "#3f7a55", .1); } }

export function hqModel(level: number, co: Look): THREE.Group {
  const k = new Kit(); pad(k); const sign = brandSign(co, 4), mark = markTexture(co);
  k.box(3, .04, 3.4, PAVE, 0, .1, 2.8); let y = 0;
  if (level === 0) { y = floors(k, 4.4, 3.2, 2, 0, -.6); roofBits(k, .6, y, -.8); k.box(1.6, .1, .9, co.color, 0, 1, 1.3); k.box(1, .75, .06, DARK, 0, .1, 1.02, { glass: true }); k.sign(sign, 2.2, .55, 0, 1.42, 1.08); }
  if (level === 1) { y = floors(k, 5.2, 3.6, 4, .4, -.8); floors(k, 2.4, 3, 2, -3, -.2, { wall: shade(co.color, .35) }); roofBits(k, .8, y, -1); k.box(2.2, .12, 1.2, co.color, .4, 1.05, 1.5); for (const s of [-.6, 1.4]) k.cyl(.05, .05, .95, STEEL, s, .1, 2, 8); k.box(1.5, .85, .06, DARK, .4, .1, 1.03, { glass: true }); k.sign(sign, 3, .75, .4, 2.98, 1.1); }
  if (level === 2) { y = floors(k, 3.6, 3.8, 7, -1.9, -1); const y2 = floors(k, 3.8, 3.4, 5, 2.2, -.8, { wall: shade(co.color, .4) }); k.box(1.2, 4.6, 2.6, "#8ec3d6", .15, .1, -.7, { glass: true }); solar(k, 1.2, y2, -.8, 4); roofBits(k, -1.8, y, -1); k.box(3.4, .14, 1.4, co.color, .1, 1.15, 1.5); for (const s of [-1.3, 1.5]) k.cyl(.06, .06, 1.05, STEEL, s, .1, 2.1, 8); k.box(2.4, .95, .06, DARK, .1, .1, 1.05, { glass: true }); k.sign(sign, 2.8, .7, -1.9, 5.2, .98); k.sign(mark, 1, 1, 2.2, 3.4, .98); }
  if (level === 3) { floors(k, 7.6, 4.8, 3, 0, -.8); y = floors(k, 4.4, 3.8, 9, -.4, -1, { y: 2.6, wall: "#dfe8ea" }); y = floors(k, 3.2, 2.8, 4, -.4, -1, { y, wall: shade(co.color, .3) }); k.box(1.2, 11, .2, "#8ec3d6", -.4, 2.6, .92, { glass: true }); k.cyl(.02, .07, 2.4, STEEL, -.4, y, -1, 6); solar(k, 2, 2.65, .6, 2); k.box(4.4, .16, 1.6, co.color, 0, 1.3, 2.2); for (const s of [-1.8, 1.8]) k.cyl(.07, .07, 1.2, STEEL, s, .1, 2.8, 8); k.box(3, 1.1, .06, DARK, 0, .1, 1.63, { glass: true }); k.sign(mark, 2, 2, -.4, y - 1.6, .45); k.sign(sign, 4, 1, 0, 2.05, 1.72); k.cyl(1, 1.1, .2, PAVE, 0, .1, 3.6, 24); k.cyl(.85, .85, .04, "#6fc3dd", 0, .28, 3.6, 24, { glass: true }); k.cyl(.05, .1, .7, "#eaf6fa", 0, .3, 3.6, 10); }
  for (const s of [-1, 1]) { k.cyl(.03, .04, 2.1, "#e7eaea", s * 1.9, .1, 3.7, 6); k.box(.7, .42, .03, co.color, s * 1.9 + .36, 1.7, 3.7, { low: 1 }); k.hedge(1.6, .3, s * 3.2, 4.1); k.lamp(s * 1.2, 4.1); }
  garden(k, 3 + level, 6); return k.build();
}
export function factoryModel(level: number, ind: IndustryId, co: Look): THREE.Group {
  const k = new Kit(); k.box(11, .1, 9, "#82ad69", 0, 0, 0, { low: .8 }); k.box(10.2, .03, 3, "#8c9599", 0, .1, 2.6);
  const wall = { beauty: "#f6e6ea", toys: "#ffe9bd", food: "#f7e3d0", fashion: "#e9e4f3", tech: "#e6eef4" }[ind]; const roof = { beauty: "#c98aa0", toys: "#d98a2b", food: "#b9573f", fashion: "#7f6aa8", tech: "#5d7f9c" }[ind]; const brick = level === 0 ? "#c98365" : wall;
  const hall = (w: number, d: number, h: number, x: number, z: number, teeth: number, col = brick) => {
    k.box(w, h, d, col, x, .1, z, { low: .82 }); k.saw(w + .1, d + .1, .75, teeth, roof, x, .1 + h, z); k.windows("front", w * .9, h * .7, Math.max(3, Math.round(w)), 1, { x, y: .35 + h * .15, z, off: d / 2, ww: .7, wh: .6, glass: "#86b8c4" }); k.windows("right", d * .9, h * .7, 3, 1, { x, y: .35 + h * .15, z, off: w / 2, ww: .7, wh: .6, glass: "#86b8c4" }); k.windows("left", d * .9, h * .7, 3, 1, { x, y: .35 + h * .15, z, off: w / 2, ww: .7, wh: .6, glass: "#86b8c4" });
    k.box(w + .1, .14, d + .1, co.color, x, .1 + h - .1, z, { low: 1 });
  };
  const dock = (x: number, z: number) => { k.box(1, .9, .06, "#5e6b71", x, .1, z + .02); for (let i = 0; i < 5; i++) k.box(1, .02, .08, "#7d8a90", x, .24 + i * .16, z + .02); k.box(1.2, .08, .5, co.color, x, 1.05, z + .25); };
  const chimney = (x: number, z: number, h: number) => { k.cyl(.2, .3, h, "#d9cbbb", x, .1, z, 12); k.cyl(.215, .225, .28, co.color, x, .1 + h * .78, z, 12); k.cyl(.23, .23, .08, DARK, x, .1 + h, z, 12); };
  const kitOf = (x: number, z: number) => { // what tells the industries apart
    if (ind === "food") for (const i of [0, 1]) { k.cyl(.52, .52, 2.3 + level * .3, "#dfe5e6", x + i * 1.15, .1, z, 16); k.cyl(0, .56, .45, "#b9c4c7", x + i * 1.15, 2.4 + level * .3, z, 16); }
    if (ind === "beauty") for (const i of [0, 1]) { k.cyl(.46, .46, 1.3, "#f7f3ee", x + i * 1.05, .4, z, 16); k.ball(.46, "#f7f3ee", x + i * 1.05, 1.7, z, .6, 2, { half: true }); k.cyl(.05, .05, 1.2, "#d9688f", x + .5, 1.4, z, 8); }
    if (ind === "toys") { const c = ["#d9402f", "#2f6fd0", "#4f9d4a"]; for (const i of [0, 1, 2]) k.box(.8, .8, .8, c[i], x + (i % 2) * .85, .1 + (i === 2 ? .8 : 0), z + (i === 2 ? .1 : 0)); }
    if (ind === "fashion") for (const i of [0, 1, 2]) k.cyl(.28, .28, 1.5, ["#e2557b", "#f0c02e", "#1f8f86"][i], x + i * .62, .1, z, 14, { top: "#fbf8f1" });
    if (ind === "tech") { k.box(1.6, 1, .9, "#f4f7f8", x + .4, .1, z); for (const i of [0, 1]) k.cyl(.3, .3, .08, DARK, x + i * .8, 1.1, z, 14); k.cyl(.03, .05, 2.4, STEEL, x + 1.4, .1, z, 6); k.ball(.32, "#ffffff", x + 1.4, 2.55, z, .5, 2, { half: true }); }
  };
  if (level === 0) { hall(5.2, 3.6, 1.5, -.8, -1.2, 2); dock(-2, .6); dock(.2, .6); chimney(2.6, -2.4, 3); kitOf(2.9, -.4); k.sign(brandSign(co, 4), 1.9, .48, -.9, 1.42, .68); }
  if (level === 1) { hall(6.4, 4, 1.8, -1.2, -1.4, 3); floors(k, 2.2, 2.4, 2, 3.4, -.6); dock(-3.2, .6); dock(-1.2, .6); dock(.8, .6); chimney(3, -3, 3.8); chimney(4, -3, 3.2); kitOf(2.7, 1.3); k.sign(brandSign(co, 4), 2.6, .65, -1.2, 1.72, .69); }
  if (level === 2) { hall(8, 3, 2.1, -.8, -2.5, 2); hall(6.2, 3, 1.8, -1.7, .1, 2, shade(co.color, .6)); floors(k, 2.4, 3, 3, 4, -.2); for (const x of [-4, -2.4, -.8, .6]) dock(x, 1.6); chimney(4, -3.4, 4.6); chimney(4.9, -2.6, 3.8); kitOf(2, .2); k.sign(brandSign(co, 4), 3, .75, -1.7, 1.75, 1.7); }
  if (level === 3) { hall(9.6, 3, 2.5, -.4, -2.7, 3, "#eef2f2"); hall(7.6, 2.7, 2.1, -1.4, .1, 2, shade(co.color, .55)); k.box(1, 3.4, 5.8, "#8ec3d6", 2.9, .1, -1.3, { glass: true }); floors(k, 1.9, 4.6, 5, 4.4, -.9, { wall: "#f7f8f6" }); solar(k, -4.4, 3.5, -3.7, 8); for (const x of [-4.6, -3, -1.4, .2, 1.8]) dock(x, 1.46); chimney(-5, -3.6, 5); chimney(-5, -2.4, 4.4); kitOf(-4.8, 3.6); k.sign(brandSign(co, 4), 4, 1, -1.4, 2.1, 1.55); k.sign(markTexture(co), 1.4, 1.4, 4.4, 3.6, 1.46); }
  k.truck(-3.4 + level * .4, 3, Math.PI / 2, co.color, .1, co.second); if (level > 1) k.truck(1.6, 3.5, -Math.PI / 2, co.color, .1, co.second);
  garden(k, 20 + level, 3); return k.build();
}
export function warehouseModel(level: number, co: Look): THREE.Group {
  const k = new Kit(); pad(k); k.box(10, .03, 3.4, "#8c9599", 0, .1, 2.4); const W = [5.4, 7.6, 9.4][level], H = [1.7, 2.3, 3.2][level];
  k.box(W, H, 4.4, "#e8ebe8", 0, .1, -1.6, { low: .85 }); for (let i = 0; i < W * 2; i++) k.box(.05, H, .05, "#cdd4d3", -W / 2 + .25 + i * .5, .1, .62); k.gable(W + .3, 4.8, .7, "#8fa0a6", 0, .1 + H, -1.6, false, "#e8ebe8"); k.box(W + .06, .3, 4.46, co.color, 0, H - .35, -1.6, { low: 1 });
  const n = [3, 4, 6][level]; for (let i = 0; i < n; i++) { const x = -W / 2 + (i + .5) * (W / n); k.box(.95, 1, .05, "#51626a", x, .1, .63); k.box(1.05, .07, .4, co.color, x, 1.18, .8); }
  for (let i = 0; i < 4 + level * 3; i++) k.box(.42, .36, .42, ["#c99a62", "#b98850", "#d6ad78"][i % 3], -4.4 + (i % 3) * .46, .13 + Math.floor(i / 3) * .36, 3.5); k.truck(.6, 2.3, Math.PI, co.color, .1, co.second); if (level) k.truck(2.6, 2.3, Math.PI, co.color, .1, co.second); if (level > 1) { k.truck(-1.4, 2.3, Math.PI, co.color, .1, co.second); k.box(1.4, 5.4, 3, "#dfe6e7", -4, .1, -2.2); k.sign(markTexture(co), 1.1, 1.1, -4, 4.7, -.68); }
  k.sign(brandSign(co, 4), 2.4, .6, 0, H - .75, .68); garden(k, 40 + level, 4); return k.build();
}
export function labModel(level: number, co: Look): THREE.Group {
  const k = new Kit(); pad(k); k.box(2.4, .04, 3, PAVE, 0, .1, 2.8); const y = floors(k, [3.6, 5, 6.4][level], 3.4, [2, 3, 4][level], -.6, -.8, { wall: "#f7fafa", band: "#bfe3e0" });
  k.cyl(1.35 + level * .25, 1.35 + level * .25, 1.1 + level * .3, "#eef4f3", 2.6 + level * .5, .1, .6, 24); k.ball(1.35 + level * .25, "#8fd3d6", 2.6 + level * .5, 1.2 + level * .3, .6, .85, 2, { half: true, glass: true }); roofBits(k, -1, y, -1); k.at(.6, y, -.7, .5, () => { k.cyl(.05, .08, .5, STEEL, 0, 0, 0, 8); k.ball(.55, "#ffffff", 0, .75, 0, .4, 2); });
  if (level > 0) { k.cyl(.6, .6, 2.4, "#bfe3e0", -4.2, .1, .4, 18, { glass: true }); for (let i = 0; i < 8; i++) { const a = i * .8; k.ball(.12, "#d9688f", -4.2 + Math.cos(a) * .3, .4 + i * .26, .4 + Math.sin(a) * .3, 1, 1); k.ball(.12, "#2f6fd0", -4.2 - Math.cos(a) * .3, .4 + i * .26, .4 - Math.sin(a) * .3, 1, 1); } }
  k.box(1.2, .85, .05, DARK, -.6, .1, .93, { glass: true }); k.box(1.7, .1, .7, "#1f8f86", -.6, 1.02, 1.2); k.sign(signTexture("Research", "#1f8f86", 4), 1.8, .45, -.6, 1.38, .98); garden(k, 60 + level, 5); void co; return k.build();
}
export function studioModel(level: number, co: Look): THREE.Group {
  const k = new Kit(); pad(k); k.box(2.4, .04, 3, PAVE, 0, .1, 2.8); const c = ["#e2557b", "#f0c02e", "#1f8f86", "#2f6fd0"]; const y = floors(k, 3.8, 3.4, 2 + level, -1.4, -.8, { wall: "#fff6e6", band: c[0] }); const y2 = floors(k, 2.6, 2.8, 1 + level, 2.2, -.6, { wall: c[1] }); if (level > 0) floors(k, 1.8, 2, 1 + level, 3.9, .6, { wall: c[2] });
  k.box(3.3, 1.95, .16, DARK, -1.4, y + .3, -.4); k.sign(posterTexture(co), 3.1, 1.75, -1.4, y + 1.28, -.3); for (const s of [-1, 1]) k.box(.12, .4, .12, DARK, -1.4 + s, y, -.4); k.at(2.2, y2, -.5, -.5, () => { k.cyl(.12, .5, .8, "#ffffff", 0, .25, 0, 14); }); 
  k.box(1.1, .85, .05, DARK, -1.4, .1, .93, { glass: true }); k.awning(1.6, c[0], -1.4, 1.2, .92, .6); for (let i = 0; i < 3; i++) { k.cyl(.02, .02, .9, STEEL, 1.2 + i * 1.1, .1, 3.2, 5); k.cyl(0, .5, .3, c[i], 1.2 + i * 1.1, .95, 3.2, 10); k.cyl(.25, .25, .05, "#fff", 1.2 + i * 1.1, .5, 3.2, 12); } garden(k, 80 + level, 4); return k.build();
}
export function siteModel(progress: number): THREE.Group {
  const k = new Kit(); k.box(11, .1, 9, "#c7a77c", 0, 0, 0); const n = Math.max(1, Math.round(progress * 3)); for (let f = 0; f < n; f++) { k.box(6, .1, 4, "#c4c8c6", 0, 1 + f * 1.1, -.6); for (const x of [-2.8, 0, 2.8]) for (const z of [-2.4, 1.2]) k.box(.16, 1, .16, "#aab0ae", x, .1 + f * 1.1, z); }
  for (const x of [-3.2, 3.2]) k.cyl(.03, .03, 1.2 + n * 1.1, "#e0a83a", x, .1, 1.7, 6); for (let f = 0; f <= n; f++) k.box(6.5, .05, .4, "#e0a83a", 0, .5 + f * 1.1, 1.7); k.box(.3, 6.5, .3, "#f0b52b", -4.2, .1, -2.6); k.box(6.4, .24, .24, "#f0b52b", -2.2, 6.4, -2.6); k.box(.7, .4, .5, "#56656c", -5, 6.1, -2.6); k.cyl(.012, .012, 2.6, DARK, .4, 3.8, -2.6, 4); k.box(.9, .3, .5, "#c98365", .4, 3.5, -2.6);
  for (let i = 0; i < 5; i++) k.box(.7, .2, .4, "#c98365", 3.8, .1 + i * .2, 2.8); for (let i = 0; i < 11; i++) k.box(.06, .5, .06, "#f4f1ea", -5 + i, .1, 4.3); k.box(10.2, .1, .04, "#d9402f", 0, .4, 4.3); return k.build();
}
export function parkModel(kind: ParkKind, level: number, co: Look, ind: IndustryId): THREE.Group {
  return kind === "hq" ? level < 0 ? homeModel(co) : hqModel(level, co) : kind === "factory" ? factoryModel(level, ind, co) : kind === "warehouse" ? warehouseModel(level, co) : kind === "lab" ? labModel(level, co) : studioModel(level, co);
}

/** Shops: 0 boutique (2.6 wide), 1 store (5.4 wide), 2 flagship (5.8 × 5.4). Depth 2.4 for the first two. */
export function shopModel(format: number, b: Look): THREE.Group {
  const k = new Kit(); const sign = brandSign(b, format === 0 ? 4 : 5), mark = markTexture(b), soft = shade(b.color, .72);
  const front = (w: number, h: number, x: number, z: number) => { k.box(w, h, .05, "#a9d6e2", x, .12, z, { glass: true, low: .9 }); const n = Math.max(1, Math.round(w / .8)); for (let i = 0; i <= n; i++) k.box(.05, h, .08, "#ffffff", x - w / 2 + (i * w) / n, .12, z); for (let i = 0; i < n; i++) k.box(.22, .3 + (i % 2) * .16, .12, i % 2 ? b.color : "#f0c98a", x - w / 2 + (i + .5) * (w / n), .12, z + .035, { low: 1 }); };
  if (format === 0) { k.box(2.5, 1.9, 2.1, soft, 0, .06, -.1); k.box(2.6, .12, 2.2, "#fff", 0, 1.96, -.1); front(2, .95, 0, .97); k.awning(2.4, b.color, 0, 1.36, .97, .55, b.second); k.box(2.4, .42, .08, b.color, 0, 1.42, .97); k.sign(sign, 1.6, .4, 0, 1.63, 1.02); k.at(0, 2.08, .5, 0, () => { k.box(.08, .2, .08, DARK, 0, 0, 0); }); k.sign(mark, .75, .75, 0, 2.6, .5); }
  if (format === 1) { k.box(5.2, 2.6, 2.2, soft, 0, .06, -.1); k.box(5.3, .14, 2.3, "#fff", 0, 2.66, -.1); front(4.6, 1.05, 0, 1.03); k.awning(5, b.color, 0, 1.46, 1.02, .6, b.second); k.windows("front", 4.8, .8, 6, 1, { y: 1.95, off: 1, ww: .6, wh: .62 }); k.box(3.4, .62, .12, b.color, 0, 2.72, .85); k.sign(sign, 3.1, .62, 0, 3.03, .92); k.sign(mark, .8, .8, -2.05, 3.16, .9); }
  if (format === 2) { k.box(5.8, .12, 5.4, PAVE, 0, 0, 0); k.box(5, 1.5, 4, "#fbfaf6", 0, .12, -.4); k.box(5.2, 2.4, 4.1, "#9fd0de", 0, 1.62, -.4, { glass: true }); for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) k.box(.07, 2.4, .07, "#fff", -2.6 + i * .866, 1.62, -.4 + s * 2.05); for (const s of [-1, 1]) for (let i = 1; i < 5; i++) k.box(.07, 2.4, .07, "#fff", s * 2.6, 1.62, -2.45 + i * .82); k.box(5.3, .08, 4.2, "#fff", 0, 2.8, -.4); for (let i = 0; i < 5; i++) k.box(.5, .7, .3, i % 2 ? b.color : "#f0c98a", -2 + i, 1.8, 1.25, { low: 1 }); k.box(5.5, .3, 4.4, b.color, 0, 4.02, -.4, { low: 1, top: shade(b.color, .25) }); front(4.4, 1.2, 0, 1.63); k.box(2.4, .1, 1.1, b.second ?? b.color, 0, 1.5, 2.1); k.sign(sign, 4.2, .84, 0, 3.3, 1.72); k.box(.3, 1.2, .3, DARK, 0, 4.3, -.4); k.cyl(1.05, 1.05, .2, "#ffffff", 0, 5.2, -.4, 24); k.sign(mark, 1.9, 1.9, 0, 6.1, -.3); k.sign(mark, 1.9, 1.9, 0, 6.1, -.42, Math.PI); for (const s of [-1, 1]) { k.box(.4, .3, .4, "#fff", s * 1.6, .12, 2.2); k.ball(.3, "#5d9f4c", s * 1.6, .62, 2.2, 1.1, 1); k.cyl(.03, .03, 2, "#e7eaea", s * 2.6, .1, 2.4, 6); k.box(.05, .9, .5, s > 0 ? b.second ?? b.color : b.color, s * 2.6, 1.15, 2.65, { low: 1 }); } }
  return k.build();
}
/** An empty place waiting for a tenant. */
export function vacantModel(size: number): THREE.Group {
  const k = new Kit(); const W = [2.5, 5.2, 5.4][size], D = size === 2 ? 5 : 2.1; k.box(W, .08, D, "#d3cdbd", 0, 0, 0); 
  if (size < 2) { k.box(W, [1.9, 2.5][size], D - .1, "#d9c3a3", 0, .06, -.1, { low: .85 }); k.box(W + .1, .1, D, "#a8583f", 0, [1.96, 2.56][size], -.1); const n = size ? 5 : 2; for (let i = 0; i < n; i++) k.box(W / n - .25, .95, .05, "#7f9aa3", -W / 2 + (i + .5) * (W / n), .15, D / 2 - .12, { glass: true }); k.box(W * .92, .36, .06, "#b89a72", 0, 1.3, D / 2 - .13); }
  else { for (let i = 0; i < 12; i++) { const s = i % 4; const t = Math.floor(i / 4) - 1; const h = .7; s === 0 ? k.box(1.6, h, .06, "#c9b48d", t * 1.75, .08, D / 2 - .1) : s === 1 ? k.box(1.6, h, .06, "#c9b48d", t * 1.75, .08, -D / 2 + .1) : k.box(.06, h, 1.5, "#c9b48d", (s === 2 ? 1 : -1) * (W / 2 - .1), .08, t * 1.6); } for (let i = 0; i < 5; i++) k.ball(.2, "#8fb070", -1.8 + i * .9, .1, Math.sin(i * 2) * 1.2, .5, 0); }
  k.at(W * .28, 0, D / 2 + .1, 0, () => { k.box(.06, 1.15, .06, "#8a6a45", 0, 0, 0); k.sign(signTexture("FOR RENT", "#d9402f", 2.6, "#fff8e6"), 1.05, .4, 0, 1.05, .05); }); return k.build();
}
export function chainModel(kind: string, name: string, color: string): THREE.Group {
  const k = new Kit(); const sign = signTexture(name, color, 5);
  if (kind === "mart") { k.box(5.6, 1.7, 3.6, "#f1ede2", 0, .06, -.6); k.box(5.7, .5, 3.7, color, 0, 1.5, -.6, { low: 1, top: "#d8d4c8" }); k.box(3.6, 1, .05, "#a9d6e2", 0, .08, 1.22, { glass: true }); k.box(3.2, .72, .1, "#fff", 0, 1.95, 1.2); k.sign(sign, 3.4, .68, 0, 2.3, 1.28); for (let i = 0; i < 4; i++) k.car(-2.1 + i * 1.4, 2.05, 0, ["#c9523f", "#e8e4da", "#3d6f9c", "#5a6b52"][i]); }
  else if (kind === "dept") { k.box(5.4, 4, 4.2, "#e8dccb", 0, .06, -.4); for (let i = 0; i < 6; i++) k.box(.2, 3.2, .16, "#f7f0e4", -2.5 + i, .7, 1.72); k.windows("front", 5, 2.7, 5, 3, { y: 1.15, off: 1.7, ww: .6, wh: .66, lit: .3 }); k.windows("right", 3.9, 3.6, 4, 4, { y: .3, z: -.4, off: 2.7, ww: .55, wh: .6 }); k.windows("left", 3.9, 3.6, 4, 4, { y: .3, z: -.4, off: 2.7, ww: .55, wh: .6 }); k.box(5.7, .25, 4.5, "#f7f0e4", 0, 4.05, -.4); k.ball(.9, "#7fae9b", 0, 4.3, -.4, 1, 2, { half: true }); k.awning(4.8, color, 0, 1.15, 1.72, .5); k.sign(sign, 2.8, .56, 0, 3.95, 1.86); }
  else { k.box(5.2, 2.3, 2.6, shade(color, .75), 0, .06, -.3); k.box(5.3, .12, 2.7, "#fff", 0, 2.36, -.3); k.box(4.6, 1.2, .05, "#a9d6e2", 0, .12, 1.02, { glass: true }); k.box(5.2, .7, .12, color, 0, 1.55, 1.02, { low: 1 }); k.sign(sign, 3.2, .64, 0, 1.9, 1.1); for (let i = 0; i < 6; i++) k.box(.3, .5, .1, i % 2 ? color : "#f0c98a", -2 + i * .8, .12, 1.06, { low: 1 }); }
  return k.build();
}

/** Where it all begins: a house with its garage open and boxes on the drive. */
function homeModel(co: Look): THREE.Group {
  const k = new Kit(); const wall = "#f3e9d6", roof = "#b5563f";
  k.box(4.2, 2.1, 3.4, wall, -1.5, 0, -.6); k.gable(4.7, 4, 1.5, roof, -1.5, 2.1, -.6, false, wall); k.box(.5, 1.3, .5, "#a8604a", -2.8, 2.5, -1.2);
  k.box(2.6, 1.7, 3, shade(wall, -.06), 1.9, 0, -.4); k.box(2.9, .16, 3.3, shade(roof, -.1), 1.9, 1.7, -.4); k.box(2, 1.3, .06, "#3a4247", 1.9, 0, 1.12); k.box(2.1, .16, .1, "#fbf8f1", 1.9, 1.3, 1.13);
  k.box(.75, 1.4, .08, co.color, -.5, 0, 1.12); k.box(1, .12, .9, "#d9cfbd", -.5, 0, 1.5); k.windows("front", 2, 1.2, 2, 1, { x: -2.4, y: .55, z: -.6, off: 1.72, lit: .9 }); k.windows("left", 2.4, 1.2, 2, 1, { x: -1.5, y: .55, z: -.6, off: 2.12 });
  k.box(2.2, .04, 3, "#cfc8ba", 1.9, 0, 2.6); for (const [x, y, z, r] of [[1.4, .04, 1.7, .2], [2, .04, 1.9, -.1], [1.6, .54, 1.75, .4], [2.7, .04, 2.3, .5]]) k.at(x, y, z, r, () => { k.box(.55, .5, .5, "#c79a63"); k.box(.56, .06, .1, "#e8d3ac", 0, .46, 0); });
  k.sign(markTexture(co), .8, .8, 1.9, 2.15, 1.3); k.tree(-4.1, 1.6, 1.3); k.tree(4, -1.4, 1.1); for (let i = 0; i < 7; i++) k.box(.09, .55, .07, "#fbf8f1", -4.2 + i * .45, 0, 2.9); k.box(2.9, .08, .05, "#fbf8f1", -2.85, .32, 2.9);
  return k.build();
}
