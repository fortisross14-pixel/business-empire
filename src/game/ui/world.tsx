import { useEffect, useMemo, useRef, useState } from "react";
import { DISTRICT_KIND, LOTS, SEGS, SEG_POP, SHOPS, chain, city, lotId, lotRent, parseLot, type CityId } from "../sim/data";
import { knows, reachOf, ways } from "../sim/market";
import { LAND_COST, entryCost, openCity } from "../sim/actions";
import { locked as closed } from "../sim/growth";
import { lv } from "../render/park";
import type { Product, S } from "../sim/state";
import { CityScene, chainSpots, districtCentre, lotPos } from "../render/city";
import { ParkScene, plotPos } from "../render/park";
import { Stage } from "../render/stage";
import { act, set, useG } from "../store";
import { sfx } from "../sfx";
import { lookKey } from "../render/logo";
import { Btn, Icon, brandLook, companyLook, money, num, pct } from "./kit";

interface Pin { id: string; key?: string; x: number; y: number; z: number; cls: string; rank: number; body: React.ReactNode; far?: number }
export let stage: Stage | null = null;

export const lensProduct = (s: S, id: string | null): Product | undefined => s.products.find((p) => p.id === id && p.active) ?? s.products.find((p) => p.active);
/** One number per district for the chosen map view. */
export function lensValues(s: S, c: CityId, lens: string, p?: Product): { v: number; label: string }[] {
  const groups = p?.targets.length ? p.targets : SEGS.map((_, i) => i);
  return city(c).districts.map((d, i) => {
    const pop = SEG_POP[c][i]; const total = groups.reduce((a, g) => a + pop[g], 0);
    if (lens === "shoppers") return { v: total, label: `${num(total)} people` };
    if (lens === "rent") { const r = lotRent(lotId(c, i, 2)); return { v: DISTRICT_KIND[d.kind].rent, label: `Store ${money(r)} a month` }; }
    if (!p) return { v: 0, label: "No product yet" };
    const f = lens === "know" ? (g: number) => knows(s, p, c, g) : (g: number) => reachOf(ways(s, p, c, i, g));
    const v = groups.reduce((a, g) => a + f(g) * pop[g], 0) / total;
    return { v, label: `${pct(v)} ${lens === "know" ? "know it" : "can find it"}` };
  });
}
const LENS_COLOR: Record<string, string> = { shoppers: "#1f8f86", know: "#7a57c2", find: "#2a78d6", rent: "#d9702a" };

function parkPins(s: S): Pin[] {
  const out: Pin[] = [];
  for (const b of s.buildings) {
    const p = plotPos(b.plot); const wait = b.ready - s.day; let sub = "", cls = "";
    if (wait > 0) { const all = b.kind === "factory" ? [25, 45, 70, 100][b.level] : 20 + b.level * 15; out.push({ id: `building:${b.id}`, ...p, y: 5, cls: "", rank: 0, body: <><span>{b.name}</span><span className="bar"><i style={{ width: `${(1 - wait / all) * 100}%` }} /></span><span>{wait} days</span></> }); continue; }
    if (b.kind === "factory") {
      const jobs = b.lines.filter((l) => l.job); const names = jobs.map((l) => l.job!.kind === "product" ? s.products.find((x) => x.id === l.job!.id)?.name : s.deals.find((x) => x.id === l.job!.id)?.client).filter(Boolean);
      if (!b.director) { sub = "needs a director"; cls = "warn"; } else sub = names.length ? names.length > 1 ? `${names[0]} +${names.length - 1}` : names[0]! : "idle";
    }
    out.push({ id: `building:${b.id}`, ...p, y: b.kind === "hq" ? 6 + Math.max(-.8, lv(s, b)) * 2.4 : 5.4 + b.level * .7, cls, rank: cls ? 0 : 1, body: <><span>{b.kind === "hq" ? lv(s, b) < 0 ? s.company : "Headquarters" : b.name}</span>{sub && <span style={{ fontWeight: 520 }}>{sub}</span>}</> });
  }
  if (!closed(s, "factory:0")) for (let i = 0; i < s.plots; i++) if (!s.buildings.some((b) => b.plot === i)) out.push({ id: `plot:${i}`, ...plotPos(i), y: 1, cls: "rent", rank: 3, body: <><Icon n="plus" s={15} />Build</> });
  if (s.plots < 12 && !closed(s, "land")) out.push({ id: "land", ...plotPos(s.plots + 1), y: 1, cls: "", rank: 4, body: <>Land for sale, {money(LAND_COST)}</> });
  return out;
}
function cityPins(s: S, c: CityId, lens: string, vals: { label: string }[] | null): Pin[] {
  const out: Pin[] = [];
  for (const h of s.shops) { const l = parseLot(h.lot); if (l.city !== c) continue; const p = lotPos(h.lot); const wait = h.ready - s.day; const empty = wait <= 0 && !h.products.length; out.push({ id: `lot:${h.lot}`, ...p, y: 2.6 + h.format, cls: empty ? "warn" : "", rank: 0, body: <><i style={{ width: 11, height: 11, borderRadius: 3, background: brandLook(s, h.brandId).color }} /><span>{brandLook(s, h.brandId).name}</span><span style={{ fontWeight: 520 }}>{wait > 0 ? `opens in ${wait} days` : empty ? "empty shelves" : `${money(h.last || h.month)} a month`}</span></> }); }
  city(c).districts.forEach((d, i) => { const p = districtCentre(i); out.push({ id: `district:${i}`, x: p.x, y: 9, z: p.z - 3, cls: "dist", rank: 1, body: <><span>{d.name}</span>{vals && <em>{vals[i].label}</em>}</> }); for (let k = 0; k < LOTS.length; k++) { const lot = lotId(c, i, k); if (s.shops.some((h) => h.lot === lot) || s.rivalShops.some((h) => h.lot === lot)) continue; out.push({ id: `lot:${lot}`, ...lotPos(lot), y: 1.8 + LOTS[k] * .5, cls: "rent", rank: 3 - LOTS[k] * .1, far: lens === "rent" ? 999 : 66, body: <>{SHOPS[LOTS[k]].name} {money(lotRent(lot))}</> }); } });
  for (const q of chainSpots(c)) out.push({ id: `chain:${q.chain}`, key: `chain:${q.chain}:${q.x}:${q.z}`, x: q.x, y: 4.2, z: q.z, cls: "", rank: 4, far: 74, body: <><i style={{ width: 11, height: 11, borderRadius: 3, background: chain(q.chain).color }} />{chain(q.chain).name}</> });
  for (const h of s.rivalShops) { if (!h.lot.startsWith(c + "-")) continue; const r = s.rivals.find((x) => x.id === h.rival)!; out.push({ id: `lot:${h.lot}`, ...lotPos(h.lot), y: 2.4, cls: "", rank: 5, far: 48, body: <span style={{ fontWeight: 560 }}>{r.name}</span> }); }
  return out;
}

export function World({ demo }: { demo?: S }) {
  const g = useG(); const s = demo ?? g.s!; const place = demo ? "aurelia" : g.place; const cv = useRef<HTMLCanvasElement>(null); const pinRef = useRef<HTMLDivElement>(null);
  const views = useRef<Record<string, ParkScene | CityScene>>({}); const [fail, setFail] = useState(false); const [up, setUp] = useState(false);
  useEffect(() => { let st: Stage; try { st = new Stage(cv.current!); } catch { setFail(true); return; } stage = st; const lost = (e: Event) => { e.preventDefault(); setFail(true); }; const c = cv.current!; c.addEventListener("webglcontextlost", lost); setUp(true); return () => { c.removeEventListener("webglcontextlost", lost); st.dispose(); if (stage === st) stage = null; views.current = {}; }; }, []);
  // Show the chosen place and keep its models in step with the company.
  const key = place === "park" ? s.buildings.map((b) => `${b.id}${b.plot}${b.level}${b.ready > s.day ? Math.floor((b.ready - s.day) / 10) : "r"}${b.lines.some((l) => l.job)}`).join() + (s.stage > 1) + s.plots + lookKey(companyLook(s)) : s.shops.map((h) => h.id + (h.ready > s.day)).join() + s.brands.map(lookKey).join() + s.rivalShops.length;
  const shown = useRef("");
  useEffect(() => { if (!stage || !up) return; let v = views.current[place]; if (!v) v = views.current[place] = place === "park" ? new ParkScene() : new CityScene(place as CityId); if (v instanceof ParkScene) v.sync(s, companyLook(s)); else v.sync(s, (id) => brandLook(s, id)); if (shown.current !== place) { stage.show(v); shown.current = place; if (demo) { stage.focus(4, 8, 62); } } }, [place, key, up]);
  useEffect(() => { if (stage) stage.calm = g.settings.calm; }, [g.settings.calm, up]);
  // Nothing to draw while a full page covers the world.
  useEffect(() => { if (stage && !demo) stage.paused = !!g.sheet; }, [g.sheet, up]);
  const p = lensProduct(s, g.product); const vals = useMemo(() => place === "park" || g.lens === "none" ? null : lensValues(s, place as CityId, g.lens, p), [place, g.lens, p?.id, Math.floor(s.day / 3), s.listings.length, s.shops.length, s.products.length]);
  useEffect(() => { const v = views.current[place]; if (!(v instanceof CityScene)) return; if (!vals) { v.paint(null); return; } const hi = Math.max(...vals.map((x) => x.v)), lo = Math.min(...vals.map((x) => x.v)); const abs = g.lens === "know" || g.lens === "find"; v.paint(vals.map((x) => ({ t: abs ? Math.max(.06, x.v) : hi > lo ? .12 + .88 * (x.v - lo) / (hi - lo) : .5, color: LENS_COLOR[g.lens] }))); }, [vals, up, place]);
  useEffect(() => { const v = views.current[place]; if (v instanceof ParkScene) v.select(g.select, s); else v?.select(g.select); if (!stage || !g.select || demo) return; const at = g.select.startsWith("lot:") && place !== "park" ? lotPos(g.select.slice(4)) : null; if (at && at.x === at.x) stage.focus(at.x, at.z, Math.min(stage.distance, 62)); }, [g.select, place, up, key]);

  const pins = demo ? [] : place === "park" ? parkPins(s) : cityPins(s, place as CityId, g.lens, vals); const list = useRef(pins); list.current = [...pins].sort((a, b) => a.rank - b.rank);
  useEffect(() => { if (!stage) return; let skip = 0; stage.onTap = (id) => { if (demo) return; if (!id && !list.current.length) return; tap(id); };
    stage.onFrame = () => { const box = pinRef.current; if (!box || !stage || demo) return; if (skip++ % 2) return; const kept: number[][] = []; const W = box.clientWidth, H = box.clientHeight; for (const q of list.current) { const el = box.querySelector<HTMLElement>(`[data-id="${q.key ?? q.id}"]`); if (!el) continue; const at = (q.far ?? 999) > stage.distance ? stage.project(q.x, q.y, q.z) : null; let ok = !!at; if (at) { const w = el.offsetWidth || 90, h = el.offsetHeight || 32; const x = Math.round(at.x - w / 2), y = Math.round(at.y - h); if (x < 2 || y < (shown.current !== "park" ? 56 : 2) || x + w > W - 2 || y + h > H - 2) ok = false; if (ok && kept.some((k) => x < k[0] + k[2] + 4 && x + w + 4 > k[0] && y < k[1] + k[3] + 3 && y + h + 3 > k[1])) ok = false; if (ok) { kept.push([x, y, w, h]); el.style.transform = `translate(${x}px,${y}px)`; } } el.style.visibility = ok ? "visible" : "hidden"; } };
  }, [up]);
  const tap = (id: string | null) => { if (!id) { set({ select: null }); return; } sfx("click"); if (id.startsWith("plot:")) set({ dialog: { kind: "build", plot: +id.slice(5) }, select: id }); else set({ select: id }); };
  const locked = !demo && place !== "park" && !s.cities.includes(place as CityId); const c = place !== "park" ? city(place as CityId) : null;
  if (fail) return <div className="world" style={{ display: "grid", placeContent: "center", textAlign: "center", padding: 30 }}><h2>The 3D view could not start</h2><p>Your game is safe. Close other tabs, then reload this page.</p><div style={{ marginTop: 14 }}><Btn kind="main" onClick={() => location.reload()}>Reload</Btn></div></div>;
  return <div className={`world ${!demo && g.select && !g.sheet && !g.select.startsWith("plot:") ? "beside" : ""}`}><canvas ref={cv} aria-label={place === "park" ? "Your business park" : `Map of ${c!.name}`} /><div className="pins" ref={pinRef}>{pins.map((q) => <button type="button" key={q.key ?? q.id} data-id={q.key ?? q.id} className={`pin ${q.cls}`} style={{ visibility: "hidden" }} onClick={() => tap(q.id)}>{q.body}</button>)}</div>
    {!demo && <div className="view"><button type="button" title="Turn left" aria-label="Turn left" onClick={() => stage?.turn(-.5)}><Icon n="turnl" /></button><button type="button" title="Turn right" aria-label="Turn right" onClick={() => stage?.turn(.5)}><Icon n="turnr" /></button><button type="button" title="Zoom out" aria-label="Zoom out" onClick={() => stage?.zoom(1.35)}><Icon n="minus" /></button><button type="button" title="Zoom in" aria-label="Zoom in" onClick={() => stage?.zoom(.74)}><Icon n="plus" /></button><button type="button" title="See everything" aria-label="See everything" onClick={() => stage?.home()}><Icon n="home" /></button></div>}
    {!demo && c && !locked && <div className="lens"><span>Show</span>{[["none", "City"], ["shoppers", p?.targets.length ? "Target customers" : "People"], ["know", "Who knows us"], ["find", "Who can find us"], ["rent", "Shops to rent"]].map(([v, t]) => <button type="button" key={v} className={g.lens === v ? "on" : ""} aria-pressed={g.lens === v} onClick={() => { sfx("click"); set({ lens: v }); if (v === "rent") stage?.home(); }}>{t}</button>)}
      {g.lens !== "none" && g.lens !== "rent" && s.products.filter((x) => x.active).length > 1 && <select aria-label="Product" value={p?.id} onChange={(e) => set({ product: e.target.value })}>{s.products.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}</div>}
    {locked && c && <div className="veil" style={{ background: "rgba(10,30,37,.32)", zIndex: 8 }}><div className="dialog" style={{ maxWidth: 440 }}><div className="body" style={{ padding: 24, display: "grid", gap: 14 }}><div><h2>{c.name}</h2><p className="note">{c.line}</p></div><div className="stats"><div className="stat"><span>People</span><strong>{num(c.people)}</strong></div><div className="stat"><span>Rents</span><strong>{c.rent > 1.2 ? "High" : c.rent > 1 ? "Fair" : "Low"}</strong></div><div className="stat"><span>Delivery cost</span><strong>{pct(c.freight)} of sales</strong></div></div><Btn kind="main" disabled={!!closed(s, "city")} onClick={() => act((x) => openCity(x, c.id), "build")}>{closed(s, "city") ?? `Open an office for ${money(entryCost(c.id))}`}</Btn></div></div></div>}
  </div>;
}
