// Finding things: products by brand, and inside a brand by type of goods, or the other way round.
import { useState } from "react";
import { INDUSTRIES, cat, industryOf, type IndustryId } from "../sim/data";
import { avgSales } from "../sim/rules";
import type { Product, S } from "../sim/state";
import { lately } from "../sim/timeline";
import { G, set } from "../store";
import { sfx } from "../sfx";
import { Choice, Icon, Mark, brandLook, money, num } from "./kit";
import { Thumb } from "./wizard";

const typeOf = (p: Product) => cat(p.cat).industry;
/** The types of goods in a list, in the fixed order of the game. */
export const typesIn = (l: Product[]): IndustryId[] => INDUSTRIES.map((i) => i.id).filter((i) => l.some((p) => typeOf(p) === i));
/** Products of one brand after the other, and inside a brand type after type. */
export const byBrand = (s: S, l = s.products.filter((p) => p.active)) => s.brands.map((b) => ({ b, types: typesIn(l.filter((p) => p.brandId === b.id)).map((t) => ({ t, l: l.filter((p) => p.brandId === b.id && typeOf(p) === t) })) })).filter((x) => x.types.length);
export const inOrder = (s: S) => byBrand(s).flatMap((x) => x.types.flatMap((y) => y.l));
export const TYPE = "type:";

export function ProductList({ s, live, open }: { s: S; live: Product[]; /** a product, a brand or a type */ open: string }) {
  const [show, setShow] = useState(false); const now = live.find((p) => p.id === open)?.name ?? s.brands.find((b) => b.id === open)?.name ?? industryOf(open.slice(TYPE.length) as IndustryId)?.name; const types = typesIn(live), by = G.group; const go = (id: string) => { sfx("click"); setShow(false); set({ product: id }); }; const sum = (l: Product[]) => { const m = lately(s, l.map((x) => x.id)); return !l.length ? "No products yet" : `${l.length} product${l.length > 1 ? "s" : ""}${m.rev ? `, ${money(m.rev)} a month` : ""}`; };
  const row = (x: Product, brand = false) => <button type="button" key={x.id} className={`pick ${x.id === open ? "on" : ""}`} aria-pressed={x.id === open} onClick={() => go(x.id)}><Thumb c={x.cat} look={brandLook(s, x.brandId)} o={x} w={58} h={50} /><span className="grow"><strong>{x.name}</strong><small>{brand && `${brandLook(s, x.brandId).name}, `}{x.dev > 0 ? `in development, ${x.dev} days` : x.launched === null ? x.made ? "being made" : "no maker" : `${num(avgSales(x, 30) * 30)} ${brand ? "a" : "sold a"} month`}</small></span></button>;
  const head = (id: string, icon: React.ReactNode, name: string, line: string) => <button type="button" className={`bhead ${id === open ? "on" : ""}`} aria-pressed={id === open} onClick={() => go(id)}>{icon}<span className="grow"><strong>{name}</strong><small>{line}</small></span><Icon n="right" s={16} /></button>;
  return <div className={`stack plist ${show ? "show" : ""}`}><button type="button" className="ptoggle" aria-expanded={show} onClick={() => { sfx("click"); setShow(!show); }}><Icon n="products" /><span className="grow"><strong>{now}</strong><small>{show ? "Choose a product, brand or type" : `All products and brands (${live.length})`}</small></span><Icon n={show ? "close" : "menu"} s={18} /></button>{live.length > 1 && <Choice label="Sort products" value={by} onChange={(v) => set({ group: v })} options={[{ v: "brand", t: "By brand" }, { v: "type", t: "By type" }]} />}
    {by === "type" && live.length > 1 ? types.map((t) => { const I = industryOf(t), l = live.filter((p) => typeOf(p) === t); return <section className="bgroup" key={t} aria-label={I.name}>{head(TYPE + t, <i className="tdot" style={{ background: I.color }} />, I.name, sum(l))}{s.brands.flatMap((b) => l.filter((p) => p.brandId === b.id)).map((p) => row(p, true))}</section>; })
      : s.brands.map((b) => { const l = live.filter((p) => p.brandId === b.id), own = typesIn(l); return <section className="bgroup" key={b.id} aria-label={b.name}>{head(b.id, <Mark b={brandLook(s, b.id)} s={30} />, b.name, sum(l))}{own.map((t) => <div className="bgroup tgroup" key={t}>{types.length > 1 && <h4><i className="tdot" style={{ background: industryOf(t).color }} />{industryOf(t).name}</h4>}{l.filter((p) => typeOf(p) === t).map((p) => row(p))}</div>)}</section>; })}</div>;
}
/** Products to choose from in a menu, under the name of their brand. */
export const ProductOptions = ({ s, live }: { s: S; live: Product[] }) => <>{byBrand(s, live).map(({ b, types }) => <optgroup key={b.id} label={b.name}>{types.flatMap(({ t, l }) => l.map((p) => <option key={p.id} value={p.id}>{p.name}{types.length > 1 ? ` (${industryOf(t).name})` : ""}</option>))}</optgroup>)}</>;
