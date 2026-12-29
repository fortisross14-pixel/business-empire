import * as THREE from "three";
import type { IndustryId, ParkKind } from "../sim/data";
import { chainModel, parkModel, shopModel } from "./buildings3d";
import { dispose } from "./kit";
import { bust } from "./people3d";
import { productModel, type Dress } from "./products3d";
import type { Look } from "./logo";
import { hasPicture, picture } from "./pictures";
/** Small pictures of 3D models for the menus, drawn once by a second renderer and kept. */
let r: THREE.WebGLRenderer | null = null; let scene: THREE.Scene; const cam = new THREE.PerspectiveCamera(24, 1, .1, 200); const cache = new Map<string, string>();
function shot(key: string, make: () => THREE.Object3D, o: { yaw: number; pitch: number; pad: number; size: number; aspect?: number }): string {
  const hit = cache.get(key); if (hit) return hit;
  if (!r) { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .98; r.shadowMap.enabled = true; scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight("#f4faff", "#b9b09a", 1.5)); const s = new THREE.DirectionalLight("#fff2da", 2.3); s.position.set(-4, 7, 6); const f = new THREE.DirectionalLight("#cfe6ff", .8); f.position.set(6, 2, 2); scene.add(s, f); }
  const m = make(); scene.add(m); const box = new THREE.Box3().setFromObject(m); const c = box.getCenter(new THREE.Vector3()); const rad = box.getSize(new THREE.Vector3()).length() / 2; const a = o.aspect ?? 1; const d = rad / Math.sin((cam.fov * Math.PI) / 360) * o.pad; cam.aspect = a; cam.updateProjectionMatrix();
  cam.position.set(c.x + Math.sin(o.yaw) * Math.cos(o.pitch) * d, c.y + Math.sin(o.pitch) * d, c.z + Math.cos(o.yaw) * Math.cos(o.pitch) * d); cam.lookAt(c); r.setPixelRatio(1); r.setSize(Math.round(o.size * a), o.size, false); r.setClearColor(0, 0); r.render(scene, cam); const url = r.domElement.toDataURL("image/png"); scene.remove(m); dispose(m); if (cache.size > 500) cache.clear(); cache.set(key, url); return url;
}
export type Outfit = Partial<Dress & { format: number; model: number }>;
const drawn = new Map<string, Promise<string>>();
/** Small and large sizes are shown smaller and larger in the same frame. */
export function productShot(cat: string, b: Look, o: Outfit = {}): string | Promise<string> {
  const model = o.model ?? 0; if (!hasPicture(cat, model)) return productShot3d(cat, b, o); const key = `${cat}|${b.name}|${b.color}|${b.mark}|${outfitKey(o)}`; let p = drawn.get(key);
  if (!p) { if (drawn.size > 300) drawn.clear(); p = picture(cat, model, b, o).catch(() => { drawn.delete(key); return productShot3d(cat, b, o); }); drawn.set(key, p); } return p;
}
/** Until its picture arrives, a product is shown as a 3D model. */
const productShot3d = (cat: string, b: Look, o: Outfit) => shot(`p|${cat}|${b.name}|${b.color}|${b.mark}|${outfitKey(o)}`, () => productModel(cat, b, { style: o.style ?? "clean", extras: o.extras ?? [] }), { yaw: .45, pitch: .3, pad: [1.3, 1.05, .88][o.format ?? 1], size: 300 });
export const outfitKey = (o: Outfit) => `${o.format ?? 1}${o.style ?? "clean"}${o.extras?.length ?? 0}m${o.model ?? 0}`;
export const bustShot = (look: number, role: string) => shot(`h|${look}|${role}`, () => bust(look, role), { yaw: .22, pitch: .04, pad: .86, size: 200 });
export const parkShot = (k: ParkKind, l: number, b: Look, i: IndustryId) => shot(`k|${k}|${l}|${b.name}|${b.color}|${b.mark}|${i}`, () => parkModel(k, l, b, i), { yaw: .6, pitch: .52, pad: .72, size: 300, aspect: 1.35 });
export const shopShot = (f: number, b: Look) => shot(`s|${f}|${b.name}|${b.color}|${b.mark}`, () => shopModel(f, b), { yaw: .5, pitch: .32, pad: .95, size: 300, aspect: 1.35 });
export const chainShot = (kind: string, name: string, color: string) => shot(`c|${name}`, () => chainModel(kind, name, color), { yaw: .5, pitch: .36, pad: .72, size: 240, aspect: 1.35 });
