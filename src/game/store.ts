import { useSyncExternalStore } from "react";
import { newGame, type Mode, type S } from "./sim/state";
import { caseOf } from "./sim/cases";
import { tick } from "./sim/tick";
import { resolveEvent } from "./sim/events";
import type { CityId } from "./sim/data";
import type { Go } from "./sim/advice";
import type { Done } from "./sim/actions";
import * as disk from "./save";
import { sfx } from "./sfx";

export type Place = "park" | CityId;
export interface Toast { id: number; tone: "good" | "bad" | "info"; text: string }
export interface Settings { sound: boolean; calm: boolean; big: boolean }
export const SETTINGS_KEY = "business-empire-3:settings";
const loadSettings = (): Settings => { const d = { sound: true, calm: matchMedia("(prefers-reduced-motion: reduce)").matches, big: false }; try { return { ...d, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") }; } catch { return d; } };
export const G = {
  s: null as S | null, ver: 0, speed: 1, paused: true, screen: "home" as "home" | "game", place: "park" as Place, sheet: null as string | null, dialog: null as Record<string, any> | null, select: null as string | null, lens: "none", product: null as string | null, toasts: [] as Toast[], saved: 0, saveState: "" as "" | "saving" | "ok" | "failed" | "newer", settings: loadSettings(), cases: {} as disk.Stars, /** what the open product designer shows, for the lessons */ draft: null as null | { at: number; cat: string; targets: number[] },
};
const subs = new Set<() => void>(); let queued = false;
export function bump() { G.ver++; if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; subs.forEach((f) => f()); }); }
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function useG() { useSyncExternalStore(sub, () => G.ver); return G; }
export function set(o: Partial<typeof G>) { Object.assign(G, o); bump(); }
export function setting(o: Partial<Settings>) { G.settings = { ...G.settings, ...o }; try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(G.settings)); } catch { /* */ } bump(); }
let tid = 0;
export function toast(tone: Toast["tone"], text: string) { if (G.toasts.some((t) => t.text === text)) return; const t = { id: ++tid, tone, text }; G.toasts = [...G.toasts.slice(-2), t]; bump(); setTimeout(() => { G.toasts = G.toasts.filter((x) => x !== t); bump(); }, tone === "bad" ? 7000 : 4500); }
/** Run a player action; shows the reason when it is refused. Returns true when it worked. */
export function act(f: (s: S) => Done, sound: Parameters<typeof sfx>[0] = "click"): boolean { if (!G.s) return false; const n = G.s.news.length ? G.s.news[0] : null; const why = f(G.s); if (why) { toast("bad", why); sfx("no"); bump(); return false; } sfx(sound); showNews(n); dirty(); bump(); return true; }
function showNews(since: S["news"][number] | null) { const s = G.s!; const i = since ? s.news.indexOf(since) : s.news.length; for (const n of s.news.slice(0, i < 0 ? 2 : i).slice(0, 2).reverse()) toast(n.tone, n.text); }
export function go(g: Go) { sfx("click"); const o: Partial<typeof G> = {}; if (g.place) { o.place = g.place; o.sheet = null; o.select = null; } if (g.sheet !== undefined) o.sheet = g.sheet; if (g.select) o.select = g.select; if (g.dialog) o.dialog = g.dialog; if (g.lens) o.lens = g.lens; if (g.product) o.product = g.product; set(o); }
export function choose(i: number) { if (!G.s) return; const t = resolveEvent(G.s, i); sfx("good"); toast("info", t); dirty(); bump(); }

// ---------- saving ----------
// `changed` keeps a tab that merely sits open from writing over one that is being played.
let changed = false; let pending = 0;
/** Each way to play keeps its own company, so a business case never replaces a long game. */
export const SLOTS: Mode[] = ["founder", "angel", "case", "free"]; const slot = () => G.s!.mode;
export function dirty() { changed = true; if (!pending) pending = window.setTimeout(() => { pending = 0; if (changed) void saveNow(); }, 1500); }
export async function saveNow(checked = false): Promise<disk.SaveResult> { if (!G.s) return "failed"; if (G.saveState === "newer") return "newer"; clearTimeout(pending); pending = 0; const r = await (checked ? disk.saveChecked : disk.save)(slot(), G.s); const was = G.saveState; if (r === "ok") changed = false; G.saveState = r === "ok" ? "ok" : r; if (r === "ok") G.saved = Date.now(); if (r === "failed" && was !== "failed") toast("bad", "Saving failed. Use Menu → Save to file to be safe."); if (r === "newer") G.paused = true; bump(); return r; }
export async function loadAll(): Promise<{ ok: boolean; saves: disk.Save[] }> { const [c, ...r] = await Promise.all([disk.loadCases(), ...SLOTS.map((m) => disk.load(m))]); if (c.ok) G.cases = { ...G.cases, ...c.stars }; return { ok: c.ok && r.every((x) => x.ok), saves: r.flatMap((x) => (x.ok && x.save ? [x.save] : [])).sort((a, b) => b.at - a.at) }; }
/** A solved case: keep the stars, and the finished company is no longer needed. */
export function solved(s: S) { if (s.won > (G.cases[s.caseId] ?? 0)) { G.cases = { ...G.cases, [s.caseId]: s.won }; void disk.saveCases(G.cases).then((ok) => { if (!ok) toast("bad", "Your stars could not be saved on this device."); }); } }
export function closeCase() { changed = false; clearTimeout(pending); pending = 0; void disk.wipe("case"); set({ screen: "home", s: null, dialog: null }); }
export function openCase(id: string) { start(caseOf(id)!.make()); dirty(); set({ paused: true, dialog: { kind: "brief" } }); }
export function openFile(x: { s: S; cases: disk.Stars }) { void disk.saveCases(x.cases); const m = { ...G.cases }; for (const [k, v] of Object.entries(x.cases)) m[k] = Math.max(m[k] ?? 0, v); G.cases = m; start(x.s); dirty(); }
export async function takeOver() { const r = await disk.load(slot()); if (r.ok && r.save) { G.saveState = "ok"; start(r.save.s); } }
export function start(s: S) { changed = false; G.saveState = ""; set({ s, screen: "game", place: "park", sheet: null, dialog: null, select: null, lens: "none", product: null, paused: s.day > 0, speed: 1, toasts: [] }); }
export function begin(company: string, color: string, ind: Parameters<typeof newGame>[2], level: S["level"], mode: Mode, who: string) { start(newGame(company, color, ind, level, undefined, mode, who)); dirty(); }
export function leave() { if (G.s && !G.s.lost && !G.s.won) void saveNow(); set({ screen: "home", s: null }); }
addEventListener("pagehide", () => { if (changed && G.s && G.saveState !== "newer") disk.saveClosing(slot(), G.s); });
document.addEventListener("visibilitychange", () => { if (document.hidden && changed && G.s && G.saveState !== "newer") disk.saveClosing(slot(), G.s); });

// ---------- time ----------
const RATE = [0, .9, 2.4, 6]; let last = 0, acc = 0, drawn = 0;
export const running = () => !!G.s && !G.paused && !G.dialog && !G.s.event && !G.s.over && !G.s.won && !G.s.lost && !G.s.grew && G.screen === "game" && G.saveState !== "newer";
function loop(now: number) {
  requestAnimationFrame(loop); const dt = Math.min(.25, (now - last) / 1000 || 0); last = now; if (!running() || document.hidden) return; const s = G.s!; acc += dt * RATE[G.speed]; let n = 0; const top = s.news[0] ?? null; const goals = s.goals.length;
  while (acc >= 1 && n < 4 && !s.event && !s.over && !s.won && !s.lost && !s.grew) { acc -= 1; n++; tick(s); changed = true; if (s.day % 30 === 0) { sfx("coin"); dirty(); } } if (acc > 1) acc = 0;
  if (n) { if (s.news[0] !== top) showNews(top); if (s.goals.length > goals) sfx("good"); if (s.event || s.lost) sfx("alert"); if (s.won) { sfx("good"); solved(s); } if (now - drawn > 160 || s.event || s.over || s.won || s.lost || s.grew) { drawn = now; bump(); } }
}
requestAnimationFrame(loop);
