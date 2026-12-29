import { useState } from "react";
import { DISTRICT_KIND, FACTORY, PARK, SEGS, SEG_POP, SHOPS, cat, chain, city, lotRent, parseLot, position, type CityId } from "../sim/data";
import { LAND_COST, buyLand, chainSays, closeShop, listingFee, moveBuilding, rentShop, sellBuilding, sellValue, toggleListing, toggleShelf, upgrade, upgradeCost } from "../sim/actions";
import { lineOutput, person, storageCap, storageUsed } from "../sim/rules";
import { STAGES, locked } from "../sim/growth";
import { lv } from "../render/park";
import type { Building, S } from "../sim/state";
import { bustShot, chainShot, parkShot, shopShot } from "../render/thumbs";
import { act, set, useG } from "../store";
import { sfx } from "../sfx";
import { Bars, Btn, Choice, Icon, Mark, Meter, Pic, Stars, Stat, brandLook, companyLook, money, num, pct } from "./kit";

export function Side() {
  const g = useG(); const s = g.s!; const id = g.select; if (!id) return null; const close = () => set({ select: null });
  const [kind, ref] = [id.slice(0, id.indexOf(":") < 0 ? undefined : id.indexOf(":")), id.slice(id.indexOf(":") + 1)];
  let title = "", sub = "", body: React.ReactNode = null;
  if (kind === "building") { const b = s.buildings.find((x) => x.id === ref); if (!b) return null; title = b.name; sub = b.kind === "factory" ? FACTORY[b.level].name : lv(s, b) < 0 ? STAGES[s.stage].line : PARK[b.kind].levels[b.level].name; if (lv(s, b) < 0) title = "Your home office"; body = <BuildingPanel s={s} b={b} />; }
  else if (kind === "land") { title = "More land"; sub = "Three more plots for your park"; body = <Btn kind="main" full onClick={() => act(buyLand, "build") && close()}>Buy for {money(LAND_COST)}</Btn>; }
  else if (kind === "lot" && g.place !== "park") { const l = parseLot(ref); const own = s.shops.find((h) => h.lot === ref), rv = s.rivalShops.find((h) => h.lot === ref); const d = city(l.city).districts[l.district]; title = own ? `${brandLook(s, own.brandId).name} ${SHOPS[l.size].name.toLowerCase()}` : rv ? s.rivals.find((r) => r.id === rv.rival)!.name : `${SHOPS[l.size].name} for rent`; sub = `${d.name}, ${DISTRICT_KIND[d.kind].line.toLowerCase()}`; body = own ? <ShopPanel key={own.id} s={s} id={own.id} /> : rv ? <RivalPanel s={s} id={rv.rival} /> : <LotPanel key={ref} s={s} lot={ref} />; }
  else if (kind === "chain" && g.place !== "park") { const c = chain(ref); title = c.name; sub = c.line; body = <ChainPanel s={s} id={ref} city={g.place as CityId} />; }
  else if (kind === "district" && g.place !== "park") { const d = city(g.place as CityId).districts[+ref]; title = d.name; sub = DISTRICT_KIND[d.kind].line; body = <DistrictPanel s={s} c={g.place as CityId} d={+ref} />; }
  if (!body) return null;
  return <aside className="side" aria-label={title}><header><div><h2>{title}</h2><p>{sub}</p></div><button type="button" className="x" aria-label="Close" onClick={close}><Icon n="close" /></button></header><div className="in">{body}</div></aside>;
}

function BuildingPanel({ s, b }: { s: S; b: Building }) {
  const [move, setMove] = useState(false); const [sure, setSure] = useState(false); const up = upgradeCost(b); const wait = b.ready - s.day; const d = person(s, b.director); const next = up === null ? null : b.kind === "factory" ? FACTORY[b.level + 1] : PARK[b.kind].levels[b.level + 1];
  const co = companyLook(s); const no = locked(s, b.kind === "factory" ? "factory:" + (b.level + 1) : b.kind);
  return <><Pic id={`${b.kind}${lv(s, b)}${co.color}${co.name}`} make={() => parkShot(b.kind, lv(s, b), co, s.industry)} w={336} h={186} />
    {wait > 0 ? <div className="stack"><h3>Ready in {wait} days</h3><Meter v={1} max={Math.max(2, wait / 4)} tone="sun" /><p className="note">You can already hire its director and design what it will make.</p></div> : null}
    {b.kind === "factory" && <><div className="row"><span className="grow">{d ? <strong>{d.name}</strong> : <strong className="bad">No director</strong>}<br />{d ? <Stars v={d.craft} label="Quality" /> : <small>Half speed, no quality bonus</small>}</span>{d && <Pic id={`${d.look}f`} make={() => bustShot(d.look, "factory")} w={58} h={58} />}<Btn small kind={d ? "" : "main"} onClick={() => set({ dialog: { kind: "hire", role: "factory", factory: b.id } })}>{d ? "Replace" : "Hire one"}</Btn></div>
      <div className="stats"><Stat k="Machines" v={`${FACTORY[b.level].machines} quality`} /><Stat k="Each line makes" v={`${money(lineOutput(s, b))} a day`} /></div>
      <div className="stack"><h3>Production lines</h3>{b.lines.map((l, i) => { const p = l.job?.kind === "product" ? s.products.find((x) => x.id === l.job!.id) : null, dl = l.job?.kind === "deal" ? s.deals.find((x) => x.id === l.job!.id) : null; return <div className="row sb" key={l.id}><span><small>Line {i + 1}</small><br /><strong>{p ? p.name : dl ? `${cat(dl.cat).name} for ${dl.client}` : "Free"}</strong></span>{p ? <Btn small onClick={() => set({ sheet: "products", product: p.id })}>Open</Btn> : dl ? <Btn small onClick={() => set({ sheet: "deals" })}>Open</Btn> : <Btn small onClick={() => set({ dialog: { kind: "product", line: l.id } })}>Use it</Btn>}</div>; })}</div></>}
    {b.kind === "warehouse" && <div className="stack"><h3>{pct(storageUsed(s) / storageCap(s))} full</h3><Meter v={storageUsed(s)} max={storageCap(s)} /><small>{money(storageUsed(s))} of goods, room for {money(storageCap(s))}</small></div>}
    {b.kind === "lab" && <Btn full icon="flask" onClick={() => set({ sheet: "factories" })}>Research projects</Btn>}
    {b.kind === "studio" && <Btn full icon="marketing" onClick={() => set({ sheet: "marketing" })}>Campaigns</Btn>}
    {b.kind === "hq" && <><p className="note">{lv(s, b) < 0 ? `Room for ${s.stage + 1} product${s.stage ? "s" : ""}. Offices and chiefs come later.` : PARK.hq.levels[b.level].gives}</p><Btn full icon="people" onClick={() => set({ sheet: "people" })}>Your people</Btn></>}
    {next && wait <= 0 && lv(s, b) >= 0 && <div className="card"><h3>Upgrade to {next.name}</h3><p className="note">{"gives" in next ? next.gives : `Machines ${FACTORY[b.level].machines} → ${next.machines} quality, ${next.lines} lines, cheaper to make`}</p><Btn kind="main" disabled={!!no || s.cash < up!} onClick={() => act((x) => upgrade(x, b.id), "build")}>{no ?? (s.cash < up! ? `Costs ${money(up!)}` : `Upgrade for ${money(up!)}`)}</Btn></div>}
    {move && <div className="stack"><h3>Move to which plot?</h3><div className="row wrap">{Array.from({ length: s.plots }, (_, i) => i).filter((i) => i !== b.plot).map((i) => <Btn small key={i} onClick={() => { act((x) => moveBuilding(x, b.id, i), "build"); setMove(false); }}>{s.buildings.find((x) => x.plot === i)?.name ?? `Plot ${i + 1}`}</Btn>)}</div></div>}
    <div className="row wrap"><Btn small onClick={() => setMove(!move)}>Move</Btn>{b.kind === "factory" && <Btn small onClick={() => set({ dialog: { kind: "rename", id: b.id, name: b.name } })}>Rename</Btn>}{b.kind !== "hq" && (sure ? <Btn small kind="danger" onClick={() => { if (act((x) => sellBuilding(x, b.id), "coin")) set({ select: null }); setSure(false); }}>Sell for {money(sellValue(b))}, sure?</Btn> : <Btn small onClick={() => setSure(true)}>Sell</Btn>)}</div></>;
}

const Profile = ({ c, d }: { c: CityId; d: number }) => { const pop = SEG_POP[c][d], all = pop.reduce((a, b) => a + b, 0); return <Bars rows={pop.map((v, i) => ({ name: SEGS[i].name, v, label: pct(v / all) })).sort((a, b) => b.v - a.v).slice(0, 5)} />; };
function LotPanel({ s, lot }: { s: S; lot: string }) {
  const l = parseLot(lot), f = SHOPS[l.size]; const [b, setB] = useState(s.brands[0]?.id ?? ""); const look = brandLook(s, b); const no = locked(s, "shop:" + l.size);
  return <><Pic id={lot[0] + l.size + look.name + look.color} make={() => shopShot(l.size, look)} w={336} h={186} /><div className="stats"><Stat k="Rent and staff" v={money(lotRent(lot) + f.staff)} sub="a month" /><Stat k="Shelves" v={f.slots} sub="products" /></div>
    <div className="stack"><h3>Who lives here</h3><Profile c={l.city} d={l.district} /></div>
    <p className="note">{l.size === 2 ? "A flagship draws people from the whole city and builds your reputation." : l.size === 1 ? "Serves this district well and pulls some shoppers from around it." : "Cheap and small. Good for one district."}</p>
    {s.brands.length > 1 && <Choice label="Brand" value={b} onChange={setB} options={s.brands.map((x) => ({ v: x.id, t: <><Mark b={x} s={20} />{x.name}</> }))} />}
    <Btn kind="main" full disabled={!!no || !s.brands.length || s.cash < f.fitout} onClick={() => act((x) => rentShop(x, lot, b), "build")}>{no ?? (s.brands.length ? `Rent it: ${money(f.fitout)} to fit out` : "Create a brand first")}</Btn></>;
}
function ShopPanel({ s, id }: { s: S; id: string }) {
  const [sure, setSure] = useState(false); const h = s.shops.find((x) => x.id === id)!; const f = SHOPS[h.format]; const look = brandLook(s, h.brandId); const wait = h.ready - s.day; const mine = s.products.filter((p) => p.active);
  return <><Pic id={"o" + h.format + look.name} make={() => shopShot(h.format, look)} w={336} h={186} />{wait > 0 ? <h3>Opens in {wait} days</h3> : <div className="stats"><Stat k="Last month" v={money(h.lastProfit)} tone={h.lastProfit < 0 ? "bad" : "good"} sub="profit" /><Stat k="Sales" v={money(h.last)} sub="last month" /></div>}
    <div className="stack"><h3>On the shelves <small>{h.products.length} of {f.slots}</small></h3>{mine.map((p) => { const on = h.products.includes(p.id); return <button type="button" key={p.id} className={`pick ${on ? "on" : ""}`} aria-pressed={on} onClick={() => act((x) => toggleShelf(x, id, p.id))}><span className="grow"><strong>{p.name}</strong><small>{cat(p.cat).name}</small></span>{on && <Icon n="check" />}</button>; })}{!mine.length && <p className="note">No products yet.</p>}</div>
    <small>Rent {money(lotRent(h.lot))} and staff {money(f.staff)} a month</small>
    {sure ? <Btn kind="danger" onClick={() => { if (act((x) => closeShop(x, id))) set({ select: null }); }}>Close it, one last rent of {money(lotRent(h.lot))}</Btn> : <Btn small onClick={() => setSure(true)}>Close this shop</Btn>}</>;
}
function RivalPanel({ s, id }: { s: S; id: string }) { const r = s.rivals.find((x) => x.id === id)!; return <><div className="stats"><Stat k="Quality" v={Math.round(r.quality)} /><Stat k="Prices" v={r.price > 1.15 ? "High" : r.price < .88 ? "Low" : "Usual"} /><Stat k="Known by" v={pct(r.know)} /></div><p className="note">{position(r.position).name}. {position(r.position).line}. Right now: {r.mood.toLowerCase()}.</p><Btn onClick={() => set({ sheet: "market" })}>Compare with us</Btn></>; }
function DistrictPanel({ s, c, d }: { s: S; c: CityId; d: number }) { const k = DISTRICT_KIND[city(c).districts[d].kind]; const pop = SEG_POP[c][d].reduce((a, b) => a + b, 0); void s; return <><div className="stats"><Stat k="People" v={num(pop)} /><Stat k="Rents" v={k.rent > 1.4 ? "Very high" : k.rent > 1 ? "High" : "Low"} /><Stat k="Footfall" v={k.traffic > 1.2 ? "Busy" : k.traffic > .95 ? "Normal" : "Quiet"} /></div><div className="stack"><h3>Who lives here</h3><Profile c={c} d={d} /></div><Btn full onClick={() => { sfx("click"); set({ lens: "rent", select: null }); }}>See shops to rent</Btn></>; }
export function ChainPanel({ s, id, city: c }: { s: S; id: string; city: CityId }) {
  const ch = chain(id); const all = s.products.filter((p) => p.active);
  return <>{ch.kind !== "online" && <Pic id={"c" + id} make={() => chainShot(ch.kind, ch.name, ch.color)} w={336} h={186} />}<div className="stats"><Stat k="Keeps" v={pct(ch.cut)} sub="of each sale" /><Stat k="Listing fee" v={money(listingFee(s, id))} sub="once" /></div>{(ch.minQuality > 0 || ch.minRep > 0) && <p className="note">Wants quality {ch.minQuality} and reputation {ch.minRep}.</p>}
    <div className="stack"><h3>Your products here</h3>{all.map((p) => { const on = s.listings.some((l) => l.chain === id && l.product === p.id && l.city === c); const no = on ? null : chainSays(s, id, p.id); return <button type="button" key={p.id} className={`pick ${on ? "on" : ""}`} disabled={!!no} aria-pressed={on} onClick={() => act((x) => toggleListing(x, id, p.id, c), on ? "click" : "good")}><span className="grow"><strong>{p.name}</strong><small className={no ? "bad" : ""}>{on ? "On sale. Tap to take it out" : no ?? `Put it on sale for ${money(listingFee(s, id))}`}</small></span>{on && <Icon n="check" />}</button>; })}{!all.length && <p className="note">Design a product first.</p>}</div></>;
}
