import { lately, sum, timeline, type By } from "../sim/timeline";
import type { Product, S } from "../sim/state";
import { cat, industryOf, position, type IndustryId } from "../sim/data";
import { labelOf, story } from "../sim/labels";
import { avgSales } from "../sim/rules";
import { set, useG } from "../store";
import { sfx } from "../sfx";
import { Btn, Choice, Empty, Lines, Mark, Stat, brandLook, money, monthName, num, pct } from "./kit";
import { ImageCard } from "./label";
import { Thumb } from "./wizard";

const SERIES = [{ name: "Revenue", color: "#2a78d6" }, { name: "Margin", color: "#eb6834" }];
const day = (d: number) => `${((d % 30) + 30) % 30 + 1} ${monthName(Math.floor(d / 30))}`; const year = (m: number) => (m < 0 ? "" : `, year ${Math.floor(m / 12) + 1}`);
const label = (at: number, by: By) => (by === "month" ? { k: monthName(at), long: monthName(at) + year(at) } : { k: day(at), long: (by === "week" ? "Week to " : "") + day(at) + year(Math.floor(at / 30)) });
const share = (x: { rev: number; margin: number }) => (x.rev > 0 ? pct(x.margin / x.rev) : "–");

/** Revenue and margin over time. Without ids it shows the whole company. */
export function MoneyLines({ s, ids, h }: { s: S; ids: string[] | null; h?: number }) {
  const g = useG(); const all = { day: timeline(s, ids, "day"), week: timeline(s, ids, "week"), month: timeline(s, ids, "month") }; const by = g.by ?? (all.day.length < 2 && all.month.length > 1 ? "month" : "day"); const data = all[by], t = sum(data);
  if (all.day.length < 2 && all.month.length < 2) return null;
  const span = `${data.length} ${by}s`, none = by === "month" || !data.length && all.month.length < 2 ? `This view needs two full ${by}s of sales.` : (s.daily?.length ?? 0) < (by === "day" ? 2 : 14) ? (by === "day" ? "The daily numbers start now." : "This view needs two full weeks.") : data.length ? "This view needs two full weeks of sales." : `Nothing sold in these ${by}s.`;
  return <div className="card money" data-t="money"><header>{data.length > 1 ? <div className="stats keys">{SERIES.map((q, i) => <Stat key={q.name} k={<><i style={{ background: q.color }} />{q.name}, {span}</>} v={money(i ? t.margin : t.rev)} tone={i && t.margin < 0 ? "bad" : ""} />)}<Stat k="Left of each sale" v={share(t)} /></div> : <h3>Revenue and margin</h3>}<Choice<By> label="Show by" value={by} onChange={(v) => set({ by: v })} options={[{ v: "day", t: "Daily" }, { v: "week", t: "Weekly" }, { v: "month", t: "Monthly" }]} /></header>
    {data.length > 1 ? <Lines h={h} name={`Revenue and margin by ${by}`} note="Margin: what is left after the goods, the stores’ share and freight" series={SERIES} data={data.map((x) => ({ ...label(x.at, by), v: [x.rev, x.margin] }))} /> : <p className="note">{none}</p>}</div>;
}

type Row = { p: Product; rev: number; margin: number };
const rowsOf = (s: S, own: Product[]): Row[] => own.map((p) => ({ p, ...lately(s, [p.id]) })).filter((r) => r.p.active || r.rev || r.margin).sort((x, y) => y.rev - x.rev);
/** Which product brings the money. In a list of one type of goods it also says whose it is. */
function Which({ s, rows, brands }: { s: S; rows: Row[]; brands?: boolean }) {
  return <div className="card"><h3>Which product brings the money</h3><table className="tbl"><thead><tr><th>Last 30 days</th>{brands && <th>Brand</th>}<th>Label</th><th className="r">Revenue</th><th className="r">Margin</th><th className="r">Left of each sale</th></tr></thead><tbody>{rows.map(({ p, rev, margin }) => { const b = s.brands.find((x) => x.id === p.brandId)!, fits = story(b, labelOf(p, b), p, p).every((x) => x.ok); return <tr key={p.id}><td><span className="row"><Thumb c={p.cat} look={brandLook(s, p.brandId)} o={p} w={44} h={38} />{p.active ? <button type="button" className="mini" onClick={() => { sfx("click"); set({ product: p.id }); }}>{p.name}</button> : <span className="note">{p.name}, no longer sold</span>}</span></td>{brands && <td>{b.name}</td>}<td>{position(labelOf(p, b)).name}{p.active && !fits && <><br /><small className="bad">Does not fit yet</small></>}</td><td className="r">{money(rev)}</td><td className={`r ${margin < 0 ? "bad" : ""}`}><strong>{money(margin)}</strong></td><td className="r">{share({ rev, margin })}</td></tr>; })}</tbody></table></div>;
}
const soldIn30 = (l: Product[]) => num(l.reduce((a, p) => a + avgSales(p, 30) * 30, 0));
/** All products of one brand together. */
export function BrandPage({ s, id }: { s: S; id: string }) {
  const b = s.brands.find((x) => x.id === id)!, look = brandLook(s, id); const own = s.products.filter((p) => p.brandId === id), live = own.filter((p) => p.active), rows = rowsOf(s, own);
  return <div className="stack" style={{ gap: 16 }}><div className="card"><div className="row" style={{ gap: 18 }}><Mark b={look} s={76} /><div className="grow stack"><div className="row sb"><div><h2>{b.name}</h2><span className="note">{position(b.position).name}</span></div><div className="row"><Btn small onClick={() => set({ dialog: { kind: "brand", id } })}>Brand colors</Btn><Btn small icon="plus" onClick={() => set({ dialog: { kind: "product", brandId: id } })}>New product</Btn></div></div>
    <div className="stats"><Stat k="Reputation" v={Math.round(b.rep)} /><Stat k="Products" v={live.length} /><Stat k="Sold in 30 days" v={soldIn30(live)} /></div></div></div></div>
    <ImageCard s={s} b={b} /><MoneyLines s={s} ids={own.map((p) => p.id)} h={200} />
    {!live.length && <Empty icon="products" title="No products yet" line={`Nothing carries the name ${b.name} so far.`} />}
    {rows.length > 0 && <Which s={s} rows={rows} />}</div>;
}
/** All products of one type together, whatever brand they carry. */
export function TypePage({ s, id }: { s: S; id: IndustryId }) {
  const I = industryOf(id), own = s.products.filter((p) => cat(p.cat).industry === id), live = own.filter((p) => p.active);
  return <div className="stack" style={{ gap: 16 }}><div className="card"><div className="row sb"><div><h2>{I.name}</h2><span className="note">{I.line}</span></div><Btn small onClick={() => set({ sheet: "market", product: live[0]?.id ?? null })}>See the market</Btn></div><div className="stats"><Stat k="Products" v={live.length} /><Stat k="Brands" v={new Set(live.map((p) => p.brandId)).size} /><Stat k="Sold in 30 days" v={soldIn30(live)} /></div></div>
    <MoneyLines s={s} ids={own.map((p) => p.id)} h={200} /><Which s={s} rows={rowsOf(s, own)} brands /></div>;
}
