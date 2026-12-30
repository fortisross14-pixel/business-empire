import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
/** Renderer, camera, light and pointer handling, shared by the park and the cities. */
export interface View { root: THREE.Group; bounds: [number, number, number, number]; home: { x: number; z: number; dist: number }; sky: string; frame?: (dt: number, t: number) => void; }
export class Stage {
  readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(26, 1, 5, 600);
  private sun = new THREE.DirectionalLight("#ffe9c2", 2.5); private view: View | null = null; private target = new THREE.Vector3(); private want = { x: 0, z: 0, dist: 70, yaw: .62 }; private cur = { x: 0, z: 0, dist: 70, yaw: .62 };
  private ray = new THREE.Raycaster(); private raf = 0; private last = 0; private keys = new Set<string>(); private ro: ResizeObserver; paused = false; calm = false;
  onTap: (id: string | null, at: { x: number; y: number }) => void = () => {}; onHover: (id: string | null) => void = () => {}; onFrame: () => void = () => {};
  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); const touch = matchMedia("(pointer: coarse)").matches;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2)); this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = .92;
    const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .4; pm.dispose();
    this.scene.add(new THREE.HemisphereLight("#dcecff", "#8a9a68", 1.25)); this.sun.castShadow = true; this.sun.shadow.mapSize.set(touch ? 2048 : 4096, touch ? 2048 : 4096); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .04; this.scene.add(this.sun, this.sun.target);
    this.pointer(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement!); this.resize();
    addEventListener("keydown", this.kd); addEventListener("keyup", this.ku); addEventListener("blur", this.kb); this.raf = requestAnimationFrame(this.loop);
  }
  private kd = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.closest?.("input,textarea,select,[role=dialog]")) return; const k = e.key.toLowerCase(); if ("wasdqe".includes(k) || k.startsWith("arrow")) this.keys.add(k); };
  private ku = (e: KeyboardEvent) => { this.keys.delete(e.key.toLowerCase()); }; private kb = () => this.keys.clear();
  show(v: View, keep = false) { if (this.view) this.scene.remove(this.view.root); this.view = v; this.scene.add(v.root); this.scene.background = new THREE.Color(v.sky); this.scene.fog = new THREE.Fog(v.sky, 150, 420); if (!keep) { const dist = this.far(v); Object.assign(this.want, v.home, { dist }); Object.assign(this.cur, v.home, { dist: this.calm ? dist : dist * 1.3 }); } this.apply(); }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); removeEventListener("keydown", this.kd); removeEventListener("keyup", this.ku); removeEventListener("blur", this.kb); this.renderer.dispose(); }
  resize() { const p = this.canvas.parentElement!; const w = p.clientWidth || 1, h = p.clientHeight || 1; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  focus(x: number, z: number, dist?: number) { this.want.x = x; this.want.z = z; if (dist) this.want.dist = dist; }
  zoom(f: number) { this.want.dist = THREE.MathUtils.clamp(this.want.dist * f, 22, 190); }
  turn(d: number) { this.want.yaw += d; }
  home() { if (this.view) Object.assign(this.want, this.view.home, { yaw: .62, dist: this.far(this.view) }); }
  /** A phone held upright is narrow, so it starts from further away. */
  private far(v: View) { return v.home.dist * (1 + Math.max(0, 1 - this.camera.aspect)); }
  private apply() {
    const c = this.cur; const pitch = THREE.MathUtils.lerp(.62, .92, THREE.MathUtils.clamp((c.dist - 25) / 110, 0, 1)); this.target.set(c.x, 0, c.z);
    this.camera.position.set(c.x + Math.sin(c.yaw) * Math.cos(pitch) * c.dist, Math.sin(pitch) * c.dist, c.z + Math.cos(c.yaw) * Math.cos(pitch) * c.dist); this.camera.lookAt(this.target); this.camera.updateMatrixWorld();
    const r = Math.min(62, c.dist * .5 + 8), s = this.sun.shadow.camera; if (Math.abs(s.right - r) > 2) { s.left = s.bottom = -r; s.right = s.top = r; s.near = 10; s.far = 220; s.updateProjectionMatrix(); }
    const q = 2; const sx = Math.round(c.x / q) * q, sz = Math.round(c.z / q) * q; this.sun.target.position.set(sx, 0, sz); this.sun.position.set(sx - 38, 78, sz + 44);
  }
  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop); const dt = Math.min(.1, (now - this.last) / 1000 || 0); this.last = now; if (this.paused || document.hidden || !this.view) return;
    const w = this.want, c = this.cur, sp = w.dist * .75 * dt; let mx = 0, mz = 0; if (this.keys.has("w") || this.keys.has("arrowup")) mz--; if (this.keys.has("s") || this.keys.has("arrowdown")) mz++; if (this.keys.has("a") || this.keys.has("arrowleft")) mx--; if (this.keys.has("d") || this.keys.has("arrowright")) mx++; if (this.keys.has("q")) w.yaw -= dt * 1.4; if (this.keys.has("e")) w.yaw += dt * 1.4;
    if (mx || mz) { const s = Math.sin(w.yaw), k = Math.cos(w.yaw); w.x += (mx * k + mz * s) * sp; w.z += (-mx * s + mz * k) * sp; } const b = this.view.bounds; w.x = THREE.MathUtils.clamp(w.x, b[0], b[1]); w.z = THREE.MathUtils.clamp(w.z, b[2], b[3]);
    const e = 1 - Math.exp(-dt * 9); c.x += (w.x - c.x) * e; c.z += (w.z - c.z) * e; c.dist += (w.dist - c.dist) * e; c.yaw += (w.yaw - c.yaw) * e; this.apply(); this.view.frame?.(this.calm ? 0 : dt, now / 1000); this.renderer.render(this.scene, this.camera); this.onFrame();
  };
  private ground(x: number, y: number) { const r = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera); const p = new THREE.Vector3(); return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p) ? p : null; }
  pick(x: number, y: number): string | null { if (!this.view) return null; this.ground(x, y); for (const h of this.ray.intersectObject(this.view.root, true)) { let o: THREE.Object3D | null = h.object; while (o) { if (o.userData.pick) return o.userData.pick; if (o.userData.skip) break; o = o.parent; } if (!h.object.userData.skip) return null; } return null; }
  /** Screen position of a world point inside the canvas, or null when behind the camera. */
  project(x: number, y: number, z: number): { x: number; y: number } | null { const v = new THREE.Vector3(x, y, z).project(this.camera); return v.z > 1 ? null : { x: (v.x + 1) / 2 * this.canvas.clientWidth, y: (1 - v.y) / 2 * this.canvas.clientHeight }; }
  get distance() { return this.cur.dist; }
  private pointer() {
    const c = this.canvas; const pts = new Map<number, { x: number; y: number }>(); let start = { x: 0, y: 0 }, moved = false, pinch = 0, ang = 0, hv = 0; c.style.touchAction = "none";
    c.addEventListener("contextmenu", (e) => e.preventDefault());
    c.addEventListener("pointerdown", (e) => { (document.activeElement as HTMLElement)?.blur?.(); c.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); start = { x: e.clientX, y: e.clientY }; moved = pts.size > 1; pinch = 0; });
    c.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === "mouse" && performance.now() - hv > 60) { hv = performance.now(); const id = this.pick(e.clientX, e.clientY); c.style.cursor = id ? "pointer" : "grab"; this.onHover(id); } return; }
      if (pts.size === 1) { if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 7) return; moved = true; if (e.buttons === 2) this.want.yaw = this.cur.yaw = this.cur.yaw - (e.clientX - p.x) * .006; else { const a = this.ground(p.x, p.y), b = this.ground(e.clientX, e.clientY); if (a && b) { this.want.x += a.x - b.x; this.want.z += a.z - b.z; this.cur.x = this.want.x; this.cur.z = this.want.z; } } p.x = e.clientX; p.y = e.clientY; this.apply(); }
      else { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), g = Math.atan2(a.y - b.y, a.x - b.x); if (pinch) { this.zoom(pinch / d); let t = g - ang; if (t > 3) t -= Math.PI * 2; if (t < -3) t += Math.PI * 2; this.want.yaw += t; } pinch = d; ang = g; moved = true; }
    });
    const up = (e: PointerEvent) => { if (pts.size === 1 && !moved && e.type === "pointerup") this.onTap(this.pick(e.clientX, e.clientY), { x: e.clientX, y: e.clientY }); pts.delete(e.pointerId); pinch = 0; }; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    c.addEventListener("wheel", (e) => { e.preventDefault(); this.zoom(Math.exp(Math.sign(e.deltaY) * Math.min(80, Math.abs(e.deltaY)) * .0018)); }, { passive: false });
  }
}
