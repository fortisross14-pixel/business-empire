import * as THREE from "three";

/**
 * Low-poly building kit. Every model in the game is composed in code from these parts and
 * merged into one or two meshes with colors baked per vertex, so a whole city costs a handful
 * of draw calls. Units: 1 = about 4 metres. Models stand on y = 0 with their front facing +z.
 */
export const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .18, metalness: .25, flatShading: true, envMapIntensity: .9 });
const tmp = new THREE.Color(), tmp2 = new THREE.Color();
export const shade = (c: string, k: number) => { tmp2.set(c); return "#" + (k < 0 ? tmp2.multiplyScalar(1 + k) : tmp2.lerp(new THREE.Color("#fff"), k)).getHexString(); };
type V = [number, number, number];

class Buf {
  p: number[] = []; c: number[] = [];
  tri(a: V, b: V, d: V, ca: THREE.Color, cb = ca, cd = ca) { this.p.push(...a, ...b, ...d); this.c.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cd.r, cd.g, cd.b); }
  mesh(m: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals();
    const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
  }
}
export type Face = "front" | "back" | "left" | "right";

export class Kit {
  private s = new Buf(); private g = new Buf(); extra: THREE.Object3D[] = [];
  private ox = 0; private oy = 0; private oz = 0; private cos = 1; private sin = 0; private k = 1;
  /** Place everything drawn inside `f` at x, y, z, turned by ry and scaled. */
  at(x: number, y: number, z: number, ry: number, f: () => void, scale = 1) {
    const old = [this.ox, this.oy, this.oz, this.cos, this.sin, this.k] as const; const o = this.pt(x, y, z);
    const c = Math.cos(ry), s = Math.sin(ry); const nc = this.cos * c - this.sin * s, ns = this.sin * c + this.cos * s;
    [this.ox, this.oy, this.oz] = o; this.cos = nc; this.sin = ns; this.k *= scale; f();
    [this.ox, this.oy, this.oz, this.cos, this.sin, this.k] = old;
  }
  private pt(x: number, y: number, z: number): V { x *= this.k; y *= this.k; z *= this.k; return [this.ox + x * this.cos + z * this.sin, this.oy + y, this.oz - x * this.sin + z * this.cos]; }
  /** Four corners counter-clockwise seen from outside; the lower edge may be darker. */
  quad(a: V, b: V, c: V, d: V, color: string, low = 1, glassy = false) {
    const hi = tmp.set(color).clone(), lo = hi.clone().multiplyScalar(low); const B = glassy ? this.g : this.s;
    const ymin = Math.min(a[1], b[1], c[1], d[1]), ymax = Math.max(a[1], b[1], c[1], d[1]) || 1;
    const col = (p: V) => (ymax - ymin > .01 && p[1] < (ymin + ymax) / 2 ? lo : hi);
    const [A, Bb, C, D] = [this.pt(...a), this.pt(...b), this.pt(...c), this.pt(...d)];
    B.tri(A, Bb, C, col(a), col(b), col(c)); B.tri(A, C, D, col(a), col(c), col(d));
  }
  triangle(a: V, b: V, c: V, color: string) { this.s.tri(this.pt(...a), this.pt(...b), this.pt(...c), tmp.set(color).clone()); }
  /** A box standing on y. */
  box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, o: { low?: number; glass?: boolean; top?: string } = {}) {
    const X = w / 2, Z = d / 2, l = o.low ?? .88, G = !!o.glass; const x0 = x - X, x1 = x + X, z0 = z - Z, z1 = z + Z, y1 = y + h;
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], color, l, G); this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], color, l, G);
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], color, l, G); this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], color, l, G);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.top ?? color, 1, G); if (y > .05) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], color, 1, G);
  }
  /** Round column, cone or tapered drum. */
  cyl(r1: number, r0: number, h: number, color: string, x = 0, y = 0, z = 0, n = 10, o: { low?: number; glass?: boolean; top?: string } = {}) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2; const p = (r: number, t: number, yy: number): V => [x + Math.sin(t) * r, yy, z + Math.cos(t) * r];
      if (r1 > .001) this.quad(p(r0, a, y), p(r0, b, y), p(r1, b, y + h), p(r1, a, y + h), color, o.low ?? .88, o.glass); else this.triangle(p(r0, a, y), p(r0, b, y), [x, y + h, z], color);
      if (r1 > .001) this.triangle([x, y + h, z], p(r1, a, y + h), p(r1, b, y + h), o.top ?? color);
    }
  }
  /** Lumpy ball: tree tops, domes (flat = squash), heads. */
  ball(r: number, color: string, x: number, y: number, z: number, sy = 1, detail = 1, o: { glass?: boolean; half?: boolean; sx?: number; sz?: number } = {}) {
    const g = new THREE.IcosahedronGeometry(r, detail); const p = g.getAttribute("position");
    const c = tmp.set(color).clone(), lo = c.clone().multiplyScalar(.8); const B = o.glass ? this.g : this.s;
    for (let i = 0; i < p.count; i += 3) {
      const v = [0, 1, 2].map((k): V => [p.getX(i + k) * (o.sx ?? 1), p.getY(i + k) * sy, p.getZ(i + k) * (o.sz ?? 1)]);
      if (o.half && v.every((q) => q[1] < .001)) continue;
      const cc = v.map((q) => (q[1] < -r * .2 ? lo : c)); const w = v.map((q) => this.pt(q[0] + x, (o.half ? Math.max(0, q[1]) : q[1]) + y, q[2] + z)); B.tri(w[0], w[1], w[2], cc[0], cc[1], cc[2]);
    }
    g.dispose();
  }
  /** Gable roof with its ridge along x (or z). */
  gable(w: number, d: number, h: number, color: string, x = 0, y = 0, z = 0, alongZ = false, wall = "#fff") {
    this.at(x, y, z, alongZ ? Math.PI / 2 : 0, () => {
      const [W, D] = alongZ ? [d / 2, w / 2] : [w / 2, d / 2];
      this.quad([-W, 0, D], [W, 0, D], [W, h, 0], [-W, h, 0], color, .9); this.quad([W, 0, -D], [-W, 0, -D], [-W, h, 0], [W, h, 0], color, .9);
      this.triangle([W, 0, D], [W, 0, -D], [W, h, 0], wall); this.triangle([-W, 0, -D], [-W, 0, D], [-W, h, 0], wall);
      this.quad([-W, 0, -D], [W, 0, -D], [W, 0, D], [-W, 0, D], shade(color, -.3));
    });
  }
  hip(w: number, d: number, h: number, color: string, x = 0, y = 0, z = 0, ridge = .35) {
    const W = w / 2, D = d / 2, r = W * ridge; this.at(x, y, z, 0, () => {
      this.quad([-W, 0, D], [W, 0, D], [r, h, 0], [-r, h, 0], color, .92); this.quad([W, 0, -D], [-W, 0, -D], [-r, h, 0], [r, h, 0], color, .92);
      this.triangle([W, 0, D], [W, 0, -D], [r, h, 0], shade(color, -.06)); this.triangle([-W, 0, -D], [-W, 0, D], [-r, h, 0], shade(color, -.06)); this.quad([-W, 0, -D], [W, 0, -D], [W, 0, D], [-W, 0, D], shade(color, -.3));
    });
  }
  /** Saw-tooth factory roof: glazed fronts, `n` teeth along z. */
  saw(w: number, d: number, h: number, n: number, color: string, x = 0, y = 0, z = 0) {
    const t = d / n; for (let i = 0; i < n; i++) { const z1 = z + d / 2 - i * t, z0 = z1 - t, W = w / 2;
      this.quad([x - W, y, z1], [x + W, y, z1], [x + W, y + h, z1], [x - W, y + h, z1], "#a9d3dd", .9, true);
      this.quad([x + W, y, z0], [x - W, y, z0], [x - W, y + h, z1], [x + W, y + h, z1], color, .85);
      this.triangle([x + W, y, z1], [x + W, y, z0], [x + W, y + h, z1], shade(color, -.1)); this.triangle([x - W, y, z0], [x - W, y, z1], [x - W, y + h, z1], shade(color, -.1)); }
  }
  /** Windows on one wall: cols × rows of glass with a light frame. */
  windows(face: Face, w: number, h: number, cols: number, rows: number, o: { x?: number; y?: number; z?: number; off: number; ww?: number; wh?: number; glass?: string; frame?: string | null; lit?: number; seed?: number }) {
    const ry = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 }[face]; const cw = w / cols, ch = h / rows; const W = cw * (o.ww ?? .56) / 2, H = ch * (o.wh ?? .56) / 2;
    this.at(o.x ?? 0, o.y ?? 0, o.z ?? 0, ry, () => {
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const cx = -w / 2 + (i + .5) * cw, cy = (j + .5) * ch, z = o.off; const f = .035;
        if (o.frame !== null) this.quad([cx - W - f, cy - H - f, z + .012], [cx + W + f, cy - H - f, z + .012], [cx + W + f, cy + H + f, z + .012], [cx - W - f, cy + H + f, z + .012], o.frame ?? "#f4f1ea");
        const lit = o.lit && ((i * 7 + j * 13 + (o.seed ?? 0) * 5) % 10) / 10 < o.lit;
        this.quad([cx - W, cy - H, z + .022], [cx + W, cy - H, z + .022], [cx + W, cy + H, z + .022], [cx - W, cy + H, z + .022], lit ? "#ffe3a1" : o.glass ?? "#5c8da6", .8, true);
      }
    });
  }
  /** Striped awning over a shop window, sloping to the front. */
  awning(w: number, color: string, x: number, y: number, z: number, depth = .5, white = "#fdfbf5") {
    const n = Math.max(3, Math.round(w / .28)), s = w / n;
    for (let i = 0; i < n; i++) { const a = x - w / 2 + i * s, b = a + s, c = i % 2 ? white : color; this.quad([a, y - .22, z + depth], [b, y - .22, z + depth], [b, y, z], [a, y, z], c, 1); this.quad([a, y - .36, z + depth], [b, y - .36, z + depth], [b, y - .22, z + depth], [a, y - .22, z + depth], shade(c, -.08), 1); }
  }
  tree(x: number, z: number, s = 1, color = "#5d9f4c", y = 0) { this.cyl(.06 * s, .09 * s, .5 * s, "#7b5b3f", x, y, z, 5); this.ball(.46 * s, color, x, y + .85 * s, z, 1.05, 1); this.ball(.32 * s, shade(color, .1), x + .2 * s, y + 1.14 * s, z + .1 * s, 1, 0); }
  pine(x: number, z: number, s = 1, color = "#3f7a55", y = 0) { this.cyl(.07 * s, .09 * s, .3 * s, "#6d5138", x, y, z, 5); for (let i = 0; i < 3; i++) this.cyl(0, (.5 - i * .12) * s, .6 * s, shade(color, i * .06), x, y + (.25 + i * .36) * s, z, 7); }
  palm(x: number, z: number, s = 1, y = 0) { for (let i = 0; i < 4; i++) this.cyl(.05 * s, .065 * s, .42 * s, i % 2 ? "#a88358" : "#96724a", x + i * i * .018 * s, y + i * .4 * s, z, 6); const tx = x + .17 * s, ty = y + 1.62 * s; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, c = Math.cos(a), q = Math.sin(a), l = .85 * s, v = .14 * s; this.quad([tx - q * v, ty, z + c * v], [tx + q * v, ty, z - c * v], [tx + c * l * .6 + q * v, ty + .1 * s, z + q * l * .6 - c * v], [tx + c * l * .6 - q * v, ty + .1 * s, z + q * l * .6 + c * v], "#4d9c50"); this.triangle([tx + c * l * .6 - q * v, ty + .1 * s, z + q * l * .6 + c * v], [tx + c * l * .6 + q * v, ty + .1 * s, z + q * l * .6 - c * v], [tx + c * l, ty - .28 * s, z + q * l], "#3f8a45"); this.triangle([tx + c * l * .6 + q * v, ty + .1 * s, z + q * l * .6 - c * v], [tx + c * l * .6 - q * v, ty + .1 * s, z + q * l * .6 + c * v], [tx + c * l, ty - .28 * s, z + q * l], "#3f8a45"); } }
  hedge(w: number, d: number, x: number, z: number, h = .26, color = "#5a9450") { this.box(w, h, d, color, x, 0, z, { low: .8, top: shade(color, .12) }); }
  lamp(x: number, z: number) { this.cyl(.022, .03, 1, "#45525a", x, 0, z, 5); this.box(.12, .09, .12, "#ffedbd", x, 1, z, { low: 1 }); }
  bench(x: number, z: number, ry = 0) { this.at(x, 0, z, ry, () => { this.box(.5, .05, .17, "#a8794f", 0, .14, 0); this.box(.5, .17, .04, "#a8794f", 0, .2, -.08); this.box(.05, .14, .15, "#4b565c", -.18, 0, 0); this.box(.05, .14, .15, "#4b565c", .18, 0, 0); }); }
  truck(x: number, z: number, ry: number, color: string, y = 0, cab = color) { this.at(x, y, z, ry, () => { this.box(.5, .52, 1.15, "#f6f4ee", 0, .16, -.2); this.box(.505, .16, 1.155, color, 0, .3, -.2, { low: 1 }); this.box(.48, .4, .36, cab, 0, .14, .6); this.box(.44, .17, .02, "#33505f", 0, .34, .785, { glass: true }); for (const [a, b] of [[-.22, .55], [.22, .55], [-.22, -.5], [.22, -.5]]) this.box(.08, .2, .22, "#2a2f33", a, 0, b); }); }
  car(x: number, z: number, ry: number, color: string) { this.at(x, 0, z, ry, () => { this.box(.36, .16, .82, color, 0, .09, 0); this.box(.31, .15, .42, "#38505c", 0, .25, -.04, { glass: true, top: shade(color, .05) }); for (const [a, b] of [[-.16, .25], [.16, .25], [-.16, -.25], [.16, -.25]]) this.box(.07, .15, .16, "#23282c", a, 0, b); this.box(.3, .05, .02, "#fff3c4", 0, .15, .41); }); }
  /** A flat picture (sign, logo) fixed to the model. */
  sign(tex: THREE.Texture, w: number, h: number, x: number, y: number, z: number, ry = 0, lit = true) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * this.k, h * this.k), lit ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }) : new THREE.MeshLambertMaterial({ map: tex, transparent: true }));
    const p = this.pt(x, y, z); m.position.set(...p); m.rotation.y = ry + Math.atan2(this.sin, this.cos); this.extra.push(m);
  }
  build(): THREE.Group { const o = new THREE.Group(); if (this.s.p.length) o.add(this.s.mesh(solid)); if (this.g.p.length) { const m = this.g.mesh(glass); m.castShadow = false; o.add(m); } this.extra.forEach((e) => o.add(e)); return o; }
}
export function rng(seed: number) { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), t | 1); r ^= r + Math.imul(r ^ (r >>> 7), r | 61); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
export function dispose(o: THREE.Object3D) { o.traverse((m) => { const x = m as THREE.Mesh; x.geometry?.dispose(); if (x.material && x.material !== solid && x.material !== glass) (x.material as THREE.Material).dispose(); }); }
