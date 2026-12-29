import * as THREE from "three";
import type { IndustryId, ParkKind } from "../sim/data";
import { chainModel, parkModel, shopModel } from "./buildings3d";
import { dispose } from "./kit";
import { bust } from "./people3d";
import { productModel, type Dress } from "./products3d";
import { lookKey, type Look } from "./logo";
import { hasArt, hasPicture, picture, place, portrait, portraits, star } from "./pictures";
import { NEWCOMERS } from "../sim/newcomer";
import { isWoman } from "../sim/state";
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
  const model = o.model ?? 0; if (!hasPicture(cat, model)) return productShot3d(cat, b, o); const key = `${cat}|${lookKey(b)}|${outfitKey(o)}`; let p = drawn.get(key);
  if (!p) { if (drawn.size > 300) drawn.clear(); p = picture(cat, model, b, o).catch(() => { drawn.delete(key); return productShot3d(cat, b, o); }); drawn.set(key, p); } return p;
}
/** Until its picture arrives, a product is shown as a 3D model. */
const productShot3d = (cat: string, b: Look, o: Outfit) => shot(`p|${cat}|${lookKey(b)}|${outfitKey(o)}`, () => productModel(cat, b, { style: o.style ?? "clean", extras: o.extras ?? [] }), { yaw: .45, pitch: .3, pad: [1.3, 1.05, .88][o.format ?? 1], size: 300 });
export const outfitKey = (o: Outfit) => `${o.format ?? 1}${o.style ?? "clean"}${o.extras?.length ?? 0}m${o.model ?? 0}`;
export const bustShot = (look: number, role: string) => shot(`h|${look}|${role}`, () => bust(look, role), { yaw: .22, pitch: .04, pad: .86, size: 200 });
/** A picture from the sheets, or the 3D model where there is none. */
const orElse = (id: string | undefined, draw: (id: string) => Promise<string>, back: () => string): string | Promise<string> => (id && hasArt(id) ? draw(id).catch(back) : back());
const seed = (t: string) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 1e6;
/** These two belong to people in the address book. */
const TAKEN = ["person-cto-5", "person-cto-10"];
/** An employee keeps the same face for life: by job, name and number. */
export function personShot(p: { name: string; look: number; role: string }) { const sex = isWoman(p.name) ? "f" : "m"; const l = portraits.filter((x) => x.sex === sex && x.id.startsWith(`person-${p.role}-`) && !TAKEN.includes(x.id)); return orElse(l[p.look % l.length]?.id, portrait, () => bustShot(p.look, p.role)); }
/** Founders and business angels, by their id in starts.ts. */
export const backerShot = (id: string, look = 0) => orElse(({ maker: "person-backer-1", seller: "person-backer-2", saver: "person-backer-3", banker: "person-backer-4", merchant: "person-backer-5", engineer: "person-backer-6" } as Record<string, string>)[id], portrait, () => bustShot(look, "cfo"));
const BOSS = ["lumiere", "dermadaily", "fern", "bigtop", "brightmind", "zapco", "crunchco", "pennywise", "maisonvert", "orbit"];
/** Ten rivals are on the first people sheet, the others and the newcomers on the bosses' own sheet (newcomers are known by their name). */
const bossPic = (id: string, name = "") => (BOSS.includes(id) ? `person-rival-${BOSS.indexOf(id) + 1}` : `person-boss-${NEWCOMERS.includes(name) ? `new-${NEWCOMERS.indexOf(name) + 1}` : id}`);
export const hasBoss = (id: string, name?: string) => hasArt(bossPic(id, name));
export const rivalShot = (id: string, name?: string) => orElse(bossPic(id, name), portrait, () => bustShot(seed(id), "cfo"));
/** A face for each of the eight customer groups. */
export const customerShot = (seg: number) => orElse(`person-customer-${seg + 1}`, portrait, () => bustShot(300 + seg * 37, "customer"));
export const contactShot = (c: { id: string; look: string }) => orElse(c.look, portrait, () => bustShot(seed(c.id), "cmo"));
export const starShot = (id: string) => orElse(id, star, () => bustShot(seed(id), "cmo"));
export const placeShot = (id: string) => place("place-" + id);
const CHAIN = ["valuemart", "grandco", "glow", "playworld", "freshly", "stylehouse", "volt", "bazaar"]; export const chainPic = (id: string) => "chain-" + (CHAIN.indexOf(id) + 1);
export const MEDIA_PIC: Record<string, string> = { social: "media-1", influencer: "media-2", tv: "media-3", street: "media-4", press: "media-5", promo: "media-6" };
export const EVENT_PIC: Record<string, string> = { materials: "event-1", recall: "event-2", craze: "event-3", fair: "event-4", review: "event-5", star: "media-2", poach: "event-6" };
export const parkShot = (k: ParkKind, l: number, b: Look, i: IndustryId) => orElse(`place-${k}-${l + 1}`, (id) => place(id, b), () => shot(`k|${k}|${l}|${lookKey(b)}|${i}`, () => parkModel(k, l, b, i), { yaw: .6, pitch: .52, pad: .72, size: 300, aspect: 1.35 }));
export const shopShot = (f: number, b: Look) => orElse(`place-shop-${f + 1}`, (id) => place(id, b), () => shot(`s|${f}|${lookKey(b)}`, () => shopModel(f, b), { yaw: .5, pitch: .32, pad: .95, size: 300, aspect: 1.35 }));
export const chainShot = (kind: string, name: string, color: string) => shot(`c|${name}`, () => chainModel(kind, name, color), { yaw: .5, pitch: .36, pad: .72, size: 240, aspect: 1.35 });
