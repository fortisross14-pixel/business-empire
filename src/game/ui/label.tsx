// Quality, price and label side by side: the heart of every product. The same three boxes appear in the
// designer and on the product page, so the player always reads the same story.
import { POSITIONS, position } from "../sim/data";
import { acceptDays, carries, DEMANDS, gapTo, headed, imageOf, mixed, story, top, type Goods } from "../sim/labels";
import { priceRatio } from "../sim/market";
import type { Brand, Product, S } from "../sim/state";
import { sfx } from "../sfx";
import { Bars, Icon, pct, price } from "./kit";
import { fans } from "./wizard";

export const priceWord = (r: number) => (r > 1.45 ? "luxury price" : r > 1.12 ? "above usual" : r < .75 ? "a bargain" : r < .92 ? "below usual" : "the usual price");
export function Trio({ b, label, o, p, children }: { b: Brand; label: string; o: Goods; p?: Product; children?: React.ReactNode }) {
  const l = story(b, label, o, p), bad = l.filter((x) => !x.ok).length; const head = { quality: ["star", "Quality", String(Math.round(o.quality)), ""], price: ["coin", "Price", price(o.price), priceWord(priceRatio(o))], label: ["tag", "Label", position(label).name, ""] } as const;
  return <div className="card trio" id="trio"><header><div><h3>Quality, price, label</h3><small className={bad ? "bad" : "good"}>{bad ? "They do not fit together yet, so fewer people buy" : "All three fit together"}</small></div>{children}</header>
    <div className="three">{l.map((x) => { const [icon, name, v, sub] = head[x.part]; return <div key={x.part} className={x.ok ? "ok" : "no"} data-t={"part-" + x.part}><span className="k"><Icon n={icon} s={17} />{name}</span><strong>{v}{sub && <small>{sub}</small>}</strong><span className="w"><Icon n={x.ok ? "check" : "alert"} s={16} />{x.line}</span></div>; })}</div></div>;
}
/** The six labels: which ones the quality can carry, and which ones fit the brand. */
export function LabelTiles({ b, quality, value, onChange, was }: { b: Brand; quality: number; value: string; onChange: (id: string) => void; /** the label it has today, always allowed */ was?: string }) {
  return <div className="grid3">{POSITIONS.map((x) => { const ok = carries(x.id, quality) || x.id === was, days = x.id === was ? 0 : acceptDays(gapTo(b, x.id)); return <button type="button" key={x.id} data-t={"label-" + x.id} className={`pick ${value === x.id ? "on" : ""}`} aria-pressed={value === x.id} disabled={!ok} onClick={() => { sfx("click"); onChange(x.id); }}><span><strong>{x.name}</strong><small style={{ display: "block" }}>{ok ? fans(x.fit) : `Needs quality ${DEMANDS[x.id].quality}, this has ${Math.round(quality)}`}</small>{ok && <small className={days ? "clashes" : "fits"}>{x.id === was ? "On the pack today" : days ? `Clashes with ${b.name}: about ${days} days` : `Fits ${b.name}`}</small>}</span></button>; })}</div>;
}
/** What the whole brand stands for, and where its products are taking it. */
export function ImageCard({ s, b }: { s: S; b: Brand }) {
  const img = imageOf(b), to = headed(s, b); const rows = POSITIONS.filter((x) => (img[x.id] ?? 0) > .015 || (to[x.id] ?? 0) > .015).sort((x, y) => (img[y.id] ?? 0) - (img[x.id] ?? 0)); const up = Object.keys(to).filter((k) => to[k] - (img[k] ?? 0) > .04).sort((x, y) => to[y] - (img[y] ?? 0) - to[x] + (img[x] ?? 0))[0];
  return <div className="card"><div><h3>What people think {b.name} stands for</h3><small>{mixed(b) > .17 ? <span className="bad">It promises too many different things, and that costs reputation</span> : up ? `“${position(up).name}” is growing, up to ${pct(to[up])} in time` : `Clear: “${position(top(img)).name}”. Every product inherits it`}</small></div><Bars max={1} rows={rows.map((x) => ({ name: x.name, v: img[x.id] ?? 0, label: pct(img[x.id] ?? 0), strong: x.id === top(img) }))} /></div>;
}
