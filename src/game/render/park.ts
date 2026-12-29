import * as THREE from "three";
import type { S } from "../sim/state";
import { cat, type IndustryId } from "../sim/data";
import { buildDays } from "../sim/actions";
import { lineOf } from "../sim/rules";
import { parkModel, siteModel } from "./buildings3d";
import { Kit, dispose, rng, shade } from "./kit";
import { lookKey, signTexture, type Look } from "./logo";
import type { View } from "./stage";
const PX = 14, PZ = 12.4;
/** Plots go down each column: 0 1 2 is the first column, 3 4 5 the second, and so on. */
export const plotPos = (i: number) => ({ x: (Math.floor(i / 3) - 1.5) * PX, z: ((i % 3) - 1) * PZ });
/** Young companies work from a house. */
export const lv = (s: S, b: { kind: string; level: number }) => (b.kind === "hq" && s.stage < 2 ? -1 : b.level);
export class ParkScene implements View {
  root = new THREE.Group(); bounds: [number, number, number, number] = [-30, 30, -22, 24]; home = { x: -8, z: 1, dist: 78 }; sky = "#c4e4ec";
  private plots: { key: string; o: THREE.Group }[] = []; private trucks: { o: THREE.Group; lane: number; t: number; v: number }[] = []; private puffs: { o: THREE.Mesh; x: number; y: number; z: number; t: number }[] = []; private pop = new Map<number, number>(); private ring: THREE.Mesh; private busy: number[] = []; private truckColor = "";
  constructor() {
    const g = new Kit(); const r = rng(5); g.box(320, .4, 240, "#93b876", 0, -.44, 0, { low: 1 });
    for (let c = 0; c <= 4; c++) g.box(2.5, .05, PZ * 3 + 2.6, "#747f85", (c - 2) * PX, -.02, 0); for (const z of [-1.5, 1.5]) g.box(PX * 4 + 2.5, .052, 2.5, "#747f85", 0, -.02, z * PZ); g.box(160, .05, 3, "#747f85", 0, -.022, 1.5 * PZ + 8); g.box(2.5, .05, 8, "#747f85", -PX, -.021, 1.5 * PZ + 4);
    for (let c = 0; c <= 4; c++) for (let j = 0; j < 27; j++) g.box(.07, .012, .7, "#e9e6da", (c - 2) * PX, .034, -18.4 + j * 1.42, { low: 1 }); for (const z of [-1.5, 1.5]) for (let j = 0; j < 40; j++) g.box(.7, .012, .07, "#e9e6da", -28 + j * 1.44, .034, z * PZ, { low: 1 }); for (let j = 0; j < 80; j++) g.box(.8, .012, .08, "#e9e6da", -78 + j * 2, .034, 1.5 * PZ + 8, { low: 1 });
    // gate
    for (const s of [-2.2, 2.2]) { g.box(.6, 1.5, .6, "#efe6d6", -PX + s, 0, 1.5 * PZ + 5); g.box(.75, .15, .75, "#c98365", -PX + s, 1.5, 1.5 * PZ + 5); } g.box(5, .18, .3, "#c98365", -PX, 2, 1.5 * PZ + 5); for (const s of [-1, 1]) g.box(.2, .7, .3, "#c98365", -PX + s * 2.2, 1.4, 1.5 * PZ + 5);
    for (let i = 0; i < 26; i++) { const s = 7 + r() * 10; g.ball(s, ["#84b56a", "#93bf74", "#75a860"][i % 3], -110 + i * 9, -s * .45, -46 - r() * 34, .5, 2); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const q = 7 + r() * 7; g.ball(q, "#84b56a", s * (56 + r() * 24), -q * .45, -30 + i * 12, .5, 2); }
    for (let i = 0; i < 150; i++) { const e = i % 4; const x = e < 2 ? -40 + r() * 80 : (e === 2 ? -1 : 1) * (33 + r() * 13), z = e === 0 ? -25 - r() * 9 : e === 1 ? 31 + r() * 16 : -22 + r() * 42; r() < .6 ? g.tree(x, z, .9 + r() * .9, ["#5d9f4c", "#6fae52", "#4f8f4a"][i % 3]) : g.pine(x, z, 1.1 + r()); }
    const o = g.build(); o.userData.skip = true; this.root.add(o); const rg = new THREE.RingGeometry(7.5, 7.75, 4, 1, Math.PI / 4); rg.rotateX(-Math.PI / 2); this.ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, depthTest: false })); this.ring.scale.set(1.04, 1, .86); this.ring.visible = false; this.ring.userData.skip = true; this.ring.renderOrder = 5; this.root.add(this.ring);
    const pg = new THREE.IcosahedronGeometry(.42, 1); for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ color: "#fbfbf8", transparent: true, opacity: .8 })); m.visible = false; m.userData.skip = true; this.puffs.push({ o: m, x: 0, y: 0, z: 0, t: i / 30 }); this.root.add(m); }
  }
  private empty(owned: boolean, next: boolean, seed: number) { const k = new Kit(); const r = rng(seed); if (owned) { k.box(11, .06, 9, "#b3d694", 0, 0, 0); for (const [w, d, x, z] of [[11, .14, 0, 4.43], [11, .14, 0, -4.43], [.14, 9, 5.43, 0], [.14, 9, -5.43, 0]]) k.box(w, .1, d, "#f6f4ea", x, 0, z); k.box(1.8, .03, .42, "#ffffff", 0, .06, 0, { low: 1 }); k.box(.42, .03, 1.8, "#ffffff", 0, .061, 0, { low: 1 }); } else { k.box(11, .05, 9, "#86b86c", 0, 0, 0); for (let i = 0; i < 26; i++) { const x = -4.9 + r() * 9.8, z = -4 + r() * 7.4; if (next && Math.abs(x) < 2 && z > .5) continue; r() < .6 ? k.tree(x, z, .8 + r() * .8) : k.pine(x, z, 1 + r() * .8); } if (next) { for (const s of [-1, 1]) k.box(.1, 1.4, .1, "#8a6a45", s, 0, 3); k.sign(signTexture("LAND FOR SALE", "#d9402f", 3.4, "#fff8e6"), 2.6, .76, 0, 1.3, 3.07); } } return k.build(); }
  sync(s: S, look: Look) {
    this.busy = []; if (this.truckColor !== lookKey(look)) { this.truckColor = lookKey(look); this.trucks.forEach((t) => this.root.remove(t.o)); this.trucks = Array.from({ length: 9 }, (_, i) => { const k = new Kit(); k.truck(0, 0, 0, look.color, 0, look.second); const o = k.build(); o.scale.setScalar(1.35); o.userData.skip = true; this.root.add(o); return { o, lane: i % 3, t: i * 31, v: 4.5 + (i % 3) * .6 }; }); }
    for (let i = 0; i < 12; i++) {
      const b = s.buildings.find((x) => x.plot === i); let key = b ? "" : i < s.plots ? "free" : i < s.plots + 3 ? "sale" : "wood"; let ind: IndustryId = s.industry;
      if (b) { const j = b.lines.map((l) => l.job).find((x) => x); if (j) ind = cat((j.kind === "product" ? s.products.find((x) => x.id === j.id) : s.deals.find((x) => x.id === j.id))?.cat ?? "cleanser").industry; const left = b.ready - s.day; key = left > 0 ? `site${Math.ceil((1 - left / buildDays(b.kind, b.level)) * 3)}` : `${b.kind}|${lv(s, b)}|${ind}|${lookKey(look)}`; if (b.kind === "factory" && left <= 0 && b.lines.some((l) => l.job)) this.busy.push(i); }
      const old = this.plots[i]; if (old?.key === key) continue; if (old) { this.root.remove(old.o); dispose(old.o); if (b) this.pop.set(i, 0); } const o = !b ? this.empty(i < s.plots, i === s.plots + 1, i + 9) : key.startsWith("site") ? siteModel(Number(key[4]) / 3 || .2) : parkModel(b.kind, lv(s, b), look, ind); const p = plotPos(i); o.position.set(p.x, 0, p.z); o.userData.pick = b ? `building:${b.id}` : i < s.plots ? `plot:${i}` : i < s.plots + 3 ? "land" : undefined; this.root.add(o); this.plots[i] = { key, o };
    }
    this.level = s.buildings.filter((b) => b.kind === "factory").map((b) => [b.plot, b.level]) as [number, number][]; void lineOf; void shade;
  }
  private level: [number, number][] = [];
  select(id: string | null, s: S) { const plot = id?.startsWith("plot:") ? +id.slice(5) : id?.startsWith("building:") ? s.buildings.find((b) => b.id === id.slice(9))?.plot : undefined; this.ring.visible = plot !== undefined; if (plot !== undefined) { const p = plotPos(plot); this.ring.position.set(p.x, .25, p.z); } }
  frame = (dt: number, t: number) => {
    const L = PZ * 3, n = Math.min(this.trucks.length, this.busy.length * 2 + 1); this.trucks.forEach((q, i) => { q.o.visible = i < n; q.t += q.v * dt; const loop = 2 * (PX + L), u = q.t % loop; const x0 = (q.lane - 2) * PX, z0 = -1.5 * PZ; const o = .55; let x, z, ry; if (u < PX) { x = x0 + u; z = z0 - o + 1.1; ry = Math.PI / 2; } else if (u < PX + L) { x = x0 + PX - o; z = z0 + u - PX; ry = 0; } else if (u < 2 * PX + L) { x = x0 + PX - (u - PX - L); z = z0 + L - o; ry = -Math.PI / 2; } else { x = x0 + o; z = z0 + L - (u - 2 * PX - L); ry = Math.PI; } q.o.position.set(x, .03, z); q.o.rotation.y = ry; });
    const chim: [number, number, number][] = []; for (const [plot, l] of this.level) if (this.busy.includes(plot)) { const p = plotPos(plot); for (const [x, z, h] of [[[2.6, -2.4, 3]], [[3, -3, 3.8], [4, -3, 3.2]], [[4, -3.4, 4.6], [4.9, -2.6, 3.8]], [[-5, -3.6, 5], [-5, -2.4, 4.4]]][l]) chim.push([p.x + x, h + .3, p.z + z]); }
    this.puffs.forEach((q, i) => { q.o.visible = chim.length > 0 && dt > 0; if (!chim.length) return; q.t += dt * .3; if (q.t >= 1) q.t -= 1; const c = chim[i % chim.length]; q.o.position.set(c[0] + q.t * q.t * 1.6, c[1] + q.t * 3.4, c[2] - q.t * .5); q.o.scale.setScalar(.35 + q.t * 1.3); (q.o.material as THREE.MeshLambertMaterial).opacity = .75 * (1 - q.t); });
    for (const [i, a] of this.pop) { const q = Math.min(1, a + (dt || 1) * 1.7); const o = this.plots[i].o; o.scale.y = q < .6 ? q / .6 * 1.08 : 1.08 - (q - .6) / .4 * .08; if (q >= 1) { o.scale.y = 1; this.pop.delete(i); } else this.pop.set(i, q); } if (this.ring.visible) (this.ring.material as THREE.MeshBasicMaterial).opacity = .65 + Math.sin(t * 5) * .3;
  };
}
