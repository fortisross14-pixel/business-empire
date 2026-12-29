import { joinLegacy, noLegacy, type Legacy } from "./sim/contacts";
import { VERSION, type S } from "./sim/state";
/**
 * Saves live in IndexedDB, with a second copy in Cache Storage and a last-second copy in
 * localStorage while the page closes. Every database call has a time limit, because a tablet
 * waking up can leave the connection hanging.
 */
export interface Save { slot: string; at: number; by: string; n: number; s: S }
export type Loaded = { ok: true; save: Save | null } | { ok: false };
const DB = "business-empire-3", CACHE = "business-empire-3-copy", LS = "business-empire-3:closing"; const me = Math.random().toString(36).slice(2);
let conn: Promise<IDBDatabase> | null = null; const seen: Record<string, number> = {};
const limit = <T,>(p: Promise<T>, ms = 4000) => Promise.race([p, new Promise<T>((_, no) => setTimeout(() => no(new Error("slow")), ms))]);
function open(): Promise<IDBDatabase> { return (conn ??= new Promise<IDBDatabase>((yes, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("saves", { keyPath: "slot" }); r.onsuccess = () => { r.result.onclose = r.result.onversionchange = () => { r.result.close(); conn = null; }; yes(r.result); }; r.onerror = () => no(r.error); }).catch((e) => { conn = null; throw e; })); }
async function tryDb<T>(f: (d: IDBDatabase) => Promise<T>): Promise<T> { for (let i = 0; ; i++) try { return await limit(open().then(f)); } catch (e) { conn = null; if (i >= 1 || (e as Error).message === "newer") throw e; } }
const dbGet = (slot: string) => tryDb((d) => new Promise<Save | null>((yes, no) => { const r = d.transaction("saves").objectStore("saves").get(slot); r.onsuccess = () => yes(r.result ?? null); r.onerror = () => no(r.error); }));
/** Compare and write inside one transaction, so an old tab cannot save over a newer game. */
const dbPut = (v: Save) => tryDb((d) => new Promise<void>((yes, no) => { const t = d.transaction("saves", "readwrite"); const o = t.objectStore("saves"); let newer = false; const r = o.get(v.slot); r.onsuccess = () => { const old = r.result as Save | undefined; if (old && old.by !== v.by && old.at > (seen[v.slot] ?? 0)) { newer = true; t.abort(); } else o.put(v); }; t.oncomplete = () => yes(); t.onabort = t.onerror = () => no(new Error(newer ? "newer" : "write")); }));
const url = (slot: string) => `${location.origin}${location.pathname}__copy__/${slot}`;
async function copyPut(v: Save) { try { if ("caches" in window) await limit(caches.open(CACHE).then((c) => c.put(url(v.slot), new Response(JSON.stringify(v))))); } catch { /* the copy is a bonus */ } }
async function copyGet(slot: string): Promise<Save | null> { try { const r = await limit(caches.open(CACHE).then((c) => c.match(url(slot)))); return r ? await r.json() : null; } catch { return null; } }
const closing = (): Save | null => { try { return JSON.parse(localStorage.getItem(LS) ?? "null"); } catch { return null; } };
export const valid = (x: any): x is Save => !!x?.s && x.s.v === VERSION && Array.isArray(x.s.products) && typeof x.s.cash === "number";

export type SaveResult = "ok" | "newer" | "failed";
export async function save(slot: string, s: S): Promise<SaveResult> {
  const v: Save = { slot, at: Math.max(Date.now(), (seen[slot] ?? 0) + 1), by: me, n: s.day, s: JSON.parse(JSON.stringify(s)) };
  try { await dbPut(v); seen[slot] = v.at; void copyPut(v); const c = closing(); if (c?.slot === slot) localStorage.removeItem(LS); return "ok"; }
  catch (e) { if ((e as Error).message === "newer") return "newer"; try { localStorage.setItem(LS, JSON.stringify(v)); await copyPut(v); seen[slot] = v.at; return "ok"; } catch { return "failed"; } }
}
/** Save, then read it back to be sure. */
export async function saveChecked(slot: string, s: S): Promise<SaveResult> { const r = await save(slot, s); if (r !== "ok") return r; const b = await load(slot); return b.ok && b.save && b.save.s.day === s.day && Math.abs(b.save.s.cash - s.cash) < 1 ? "ok" : "failed"; }
export async function load(slot: string): Promise<Loaded> {
  let db: Save | null = null, bad = false; try { db = await dbGet(slot); } catch { bad = true; }
  const c = closing(); const all = [db, await copyGet(slot), c?.slot === slot ? c : null].filter(valid).sort((a, b) => b.at - a.at);
  if (all[0]) { seen[slot] = Math.max(all[0].at, db?.at ?? 0); return { ok: true, save: all[0] }; } return bad ? { ok: false } : { ok: true, save: null };
}
/** The page is closing: only a synchronous write is sure to finish. */
export function saveClosing(slot: string, s: S) { try { const old = closing(); if (old && old.by !== me && old.at > (seen[slot] ?? 0)) return; localStorage.setItem(LS, JSON.stringify({ slot, at: Date.now(), by: me, n: s.day, s } satisfies Save)); } catch { /* full */ } void save(slot, s); }
export async function wipe(slot: string) { try { await tryDb((d) => new Promise<void>((yes, no) => { const t = d.transaction("saves", "readwrite"); t.objectStore("saves").delete(slot); t.oncomplete = () => yes(); t.onerror = () => no(t.error); })); } catch { /* */ } try { await (await caches.open(CACHE)).delete(url(slot)); } catch { /* */ } if (closing()?.slot === slot) localStorage.removeItem(LS); delete seen[slot]; }
/** Stars won in business cases. Two copies, merged: a star once won is never lost. */
const LSC = "business-empire-3:cases"; export type Stars = Record<string, number>;
const best = (...all: (Stars | null | undefined)[]) => { const o: Stars = {}; for (const a of all) for (const [k, v] of Object.entries(a ?? {})) if (typeof v === "number") o[k] = Math.max(o[k] ?? 0, Math.min(3, v)); return o; };
const lsCases = (): Stars | null => { try { return JSON.parse(localStorage.getItem(LSC) ?? "null"); } catch { return null; } };
export async function loadCases(): Promise<{ ok: boolean; stars: Stars }> { try { const r = (await dbGet("cases")) as unknown as { stars: Stars } | null; return { ok: true, stars: best(r?.stars, lsCases()) }; } catch { const l = lsCases(); return { ok: !!l, stars: best(l) }; } }
export async function saveCases(s: Stars): Promise<boolean> { const old = lsCases(); const v = best(s, old); let ok = false; try { localStorage.setItem(LSC, JSON.stringify(v)); ok = true; } catch { /* full */ } try { await tryDb((d) => new Promise<void>((yes, no) => { const t = d.transaction("saves", "readwrite"); const o = t.objectStore("saves"); const r = o.get("cases"); r.onsuccess = () => o.put({ slot: "cases", stars: best(v, r.result?.stars) }); t.oncomplete = () => yes(); t.onabort = t.onerror = () => no(t.error); })); ok = true; } catch { /* the other copy holds it */ } return ok; }
/** The address book lives beside the stars and is merged the same way. */
const LSB = "business-empire-3:book"; const lsBook = (): Legacy | null => { try { return JSON.parse(localStorage.getItem(LSB) ?? "null"); } catch { return null; } };
export async function loadBook(): Promise<{ ok: boolean; book: Legacy }> { try { const r = (await dbGet("book")) as unknown as { book: Legacy } | null; return { ok: true, book: joinLegacy(r?.book, lsBook()) }; } catch { const l = lsBook(); return { ok: !!l, book: l ? joinLegacy(l) : noLegacy() }; } }
export async function saveBook(b: Legacy): Promise<boolean> { const v = joinLegacy(b, lsBook()); let ok = false; try { localStorage.setItem(LSB, JSON.stringify(v)); ok = true; } catch { /* full */ } try { await tryDb((d) => new Promise<void>((yes, no) => { const t = d.transaction("saves", "readwrite"); const o = t.objectStore("saves"); const r = o.get("book"); r.onsuccess = () => o.put({ slot: "book", book: joinLegacy(v, r.result?.book) }); t.oncomplete = () => yes(); t.onabort = t.onerror = () => no(t.error); })); ok = true; } catch { /* the other copy holds it */ } return ok; }
export function toFile(s: S, cases: Stars = {}, book: Legacy = noLegacy()) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ slot: "file", at: Date.now(), by: me, n: s.day, s, cases, book })], { type: "application/json" })); a.download = `business-empire-${s.company.replace(/\W+/g, "-").toLowerCase()}-day${s.day}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
export async function fromFile(f: File): Promise<{ s: S; cases: Stars; book: Legacy } | null> { try { const x = JSON.parse(await f.text()); return valid(x) ? { s: x.s, cases: best((x as { cases?: Stars }).cases), book: joinLegacy((x as { book?: Legacy }).book) } : null; } catch { return null; } }
