import { useEffect, useMemo, useRef, useState } from "react";
import { BRAND_COLORS, INDUSTRIES, type IndustryId } from "../sim/data";
import { ANGEL_CASH, FOUNDER_CASH, newGame, type Mode, type S } from "../sim/state";
import { CASES, OPENS, caseOf } from "../sim/cases";
import { ANGELS, TALENTS, type AngelSeed } from "../sim/starts";
import { begin, loadAll, openFile, set, start, toast, useG } from "../store";
import { fromFile, toFile, type Save } from "../save";
import { backerShot, productShot } from "../render/thumbs";
import { Btn, Choice, Dialog, Field, Pic, dateOf, money } from "./kit";
import { AddressBook, CaseList, solvedCount } from "./cases";
import { Room } from "./launch";
import { nextUp } from "./board";
import { TAKE, contact, freeStars } from "../sim/contacts";
import { contactShot } from "../render/thumbs";
import { World } from "./world";
import { Settings } from "./dialogs";

const DEMO: S = (() => { const s = newGame("Aurea", "#1f8f86", "beauty", "normal", 4); s.brands.push({ id: "b", name: "Aurea", color: "#1f8f86", mark: "leaf" } as S["brands"][number]); s.shops = [["1-4", 2], ["4-2", 1], ["0-0", 0], ["4-0", 0]].filter(([l]) => !s.rivalShops.some((r) => r.lot === `aurelia-${l}`)).map(([l, f], i) => ({ id: "s" + i, lot: `aurelia-${l}`, brandId: "b", format: f as number, products: [], ready: 0, takings: 0, profit: 0, month: 0, last: 0, lastProfit: 0 })); return s; })();
// Asked before the 3D view starts, so the menu knows straight away whether there is a game to continue.
let early: ReturnType<typeof loadAll> | null = loadAll();
const NAMES = ["Aurea", "Northwind", "Bellamy", "Solara", "Kinfolk", "Maren & Co", "Lumen", "Oakhart"];
type Long = "founder" | "angel"; const LONG: Record<Long, { name: string; line: string; icon: string }> = { founder: { name: "Entrepreneur", line: "One idea and your savings", icon: "home" }, angel: { name: "Business angel", line: "Money, and promises", icon: "finance" } };
const modeName = (m: Mode) => (m === "case" ? "Business case" : m === "free" ? "Free play" : LONG[m].name);
export function Home() {
  const g = useG(); const [saves, setSaves] = useState<Save[] | undefined>(); const [slow, setSlow] = useState(false); const [dlg, setDlg] = useState<"" | "cases" | "settings" | "room" | "book" | Long>(g.toBook ? "book" : ""); const [sure, setSure] = useState<Long | null>(null); const file = useRef<HTMLInputElement>(null);
  const look = async () => { setSlow(false); const r = await (early ?? loadAll()); early = null; setSaves(r.saves); setSlow(!r.ok); }; useEffect(() => { void look(); }, []);
  const n = solvedCount(g.cases); const last = saves?.[0]; const has = (m: Mode) => saves?.find((x) => x.s.mode === m); const what = (v: Save) => (v.s.caseId ? caseOf(v.s.caseId)?.name : `${v.s.company}, ${dateOf(v.s.day)}`);
  const long = (m: Long) => { const v = has(m), off = n < OPENS[m]; return <Btn key={m} icon={off ? "lock" : LONG[m].icon} disabled={!saves || off} onClick={() => (v ? setSure(m) : setDlg(m))}>{LONG[m].name}<small>{off ? `solve ${OPENS[m] - n} more case${OPENS[m] - n > 1 ? "s" : ""}` : v ? what(v) : LONG[m].line}</small></Btn>; };
  const v = sure && has(sure);
  return <div className="home"><World demo={DEMO} /><main className="panel"><h1>Business Empire</h1><p>From one idea to a city full of your brand.</p><div className="menu">
    {last && <Btn kind="main" icon="play" onClick={() => start(last.s)}>Continue<small>{what(last)}</small></Btn>}{last && !last.s.caseId && nextUp(last.s) && <p className="hook">{nextUp(last.s)}.</p>}
    {!saves && <Btn disabled>Looking for your saved games…</Btn>}{slow && <Btn icon="alert" onClick={look}>Your saves are slow to open. Try again</Btn>}
    <Btn kind={saves && !last ? "main" : ""} icon="deals" disabled={!saves} onClick={() => setDlg("cases")}>Business cases<small>{n ? `${n} of ${CASES.length} solved` : "start here"}</small></Btn>{long("founder")}{long("angel")}
    <div className="grid2" style={{ gap: 8 }}><Btn small icon="star" onClick={() => setDlg("room")}>Launch room</Btn><Btn small icon="people" disabled={!saves} onClick={() => setDlg("book")}>Address book{freeStars(g.cases, g.book) > 2 ? ` (${freeStars(g.cases, g.book)})` : ""}</Btn></div>
    <div className="grid2" style={{ gap: 8 }}><Btn small icon="up" onClick={() => file.current!.click()}>Open a file</Btn><Btn small icon="menu" onClick={() => setDlg("settings")}>Settings, version</Btn></div>
    <Btn kind="quiet" small onClick={() => { location.hash = "classic"; location.reload(); }}>Classic edition, the old 2.3 game</Btn></div>
    <div className="foot"><span>Version {__BUILD__.n}, {__BUILD__.date}</span><span>Laptop or tablet</span></div>
    <input ref={file} type="file" accept=".json,application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; const x = await fromFile(f); if (x) openFile(x); else toast("bad", "That file is not a Business Empire save."); }} /></main>
    <div className="toasts" role="status">{g.toasts.map((t) => <div key={t.id} className={t.tone}>{t.text}</div>)}</div>
    {dlg === "cases" && <CaseList running={has("case")?.s.caseId} onClose={() => setDlg("")} />}
    {dlg === "room" && <Room onClose={() => setDlg("")} />}{dlg === "book" && <AddressBook onClose={() => { setDlg(""); set({ toBook: false }); }} />}
    {(dlg === "founder" || dlg === "angel") && <NewGame mode={dlg} onClose={() => setDlg("")} />}
    {sure && v && <Dialog title={modeName(sure)} sub={`${v.s.company} is at ${dateOf(v.s.day)}. A new company replaces it.`} onClose={() => setSure(null)} wide={560} foot={<><Btn onClick={() => toFile(v.s, g.cases, g.book)}>Save to file</Btn><Btn onClick={() => { setDlg(sure); setSure(null); }}>New company</Btn><Btn kind="main" onClick={() => start(v.s)}>Continue</Btn></>}><span /></Dialog>}
    {dlg === "settings" && <Dialog title="Settings" onClose={() => setDlg("")} wide={560}><Settings /></Dialog>}</div>;
}
function NewGame({ mode, onClose }: { mode: Long; onClose: () => void }) {
  const list = mode === "founder" ? TALENTS : ANGELS; const g = useG(); const [take, setTake] = useState<string[]>([]);
  const [name, setName] = useState(() => NAMES[Math.floor(Math.random() * NAMES.length)]); const [color, setColor] = useState(BRAND_COLORS[4]); const [ind, setInd] = useState<IndustryId>("beauty"); const [level, setLevel] = useState<S["level"]>("normal"); const [who, setWho] = useState(list[0].id); const b = useMemo(() => ({ name: "Aurea", color, mark: "circle" as const }), [color]);
  const pic: Record<IndustryId, string> = { beauty: "moisturizer", toys: "plush", food: "cookies", fashion: "cap", tech: "headphones" }; const angel = ANGELS.find((a) => a.id === who); const cash = (l: S["level"]) => (mode === "founder" ? FOUNDER_CASH[l] : angel!.cash * ANGEL_CASH[l]);
  return <Dialog title={mode === "founder" ? "Start as an entrepreneur" : "Start with a business angel"} sub={mode === "founder" ? "One product, made by a supplier. Everything else has to be earned." : "Stores, factories and several products from the first day. The angel expects results."} onClose={onClose} wide={960} foot={<><span className="grow note">{mode === "angel" ? `You keep ${Math.round((1 - angel!.share) * 100)}% of the company.` : "The bank lends a little from the first day."}</span><Btn kind="main" icon="right" disabled={!name.trim()} onClick={() => { begin(name.trim(), color, ind, level, mode, who, take); set({ paused: true }); }}>Open for business</Btn></>}>
    <div className="stack" style={{ gap: 16 }}><Field label={mode === "founder" ? "Who are you?" : "Who pays?"}><div className="grid3">{list.map((x) => <button type="button" key={x.id} className={`pick ${who === x.id ? "on" : ""}`} aria-pressed={who === x.id} onClick={() => setWho(x.id)}><Pic id={"w" + x.id} make={() => backerShot(x.id, x.look)} w={74} h={74} /><span><strong>{x.name}</strong><small>{x.line}</small><small style={{ display: "block", color: "var(--blue)" }}>{x.gives}</small>{mode === "angel" && <small style={{ display: "block" }}>{money((x as AngelSeed).cash)} for {Math.round((x as AngelSeed).share * 100)}%</small>}</span></button>)}</div></Field>
      <Field label="First industry" hint="You can enter others later"><div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10 }}>{INDUSTRIES.map((i) => <button type="button" key={i.id} className={`pick v ${ind === i.id ? "on" : ""}`} aria-pressed={ind === i.id} onClick={() => setInd(i.id)}><Pic id={i.id + color} make={() => productShot(pic[i.id], b)} w={130} h={84} /><span><strong>{i.name}</strong><small>{i.line}</small></span></button>)}</div></Field>
      <div className="cols c2"><Field label="Company name"><input type="text" maxLength={18} value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label="Company color"><div className="swatches">{BRAND_COLORS.map((c) => <button type="button" key={c} aria-label={`Color ${c}`} aria-pressed={c === color} className={c === color ? "on" : ""} style={{ background: c }} onClick={() => setColor(c)} />)}</div></Field></div>
      {g.book.owned.length > 0 && <Field label="Who comes along?" hint={`Up to ${TAKE} from your address book`}><div className="grid3">{g.book.owned.map((id) => contact(id)!).map((c) => <button type="button" key={c.id} className={`pick ${take.includes(c.id) ? "on" : ""}`} aria-pressed={take.includes(c.id)} disabled={!take.includes(c.id) && take.length >= TAKE} onClick={() => setTake(take.includes(c.id) ? take.filter((x) => x !== c.id) : [...take, c.id])}><Pic id={"con" + c.id} make={() => contactShot(c)} w={54} h={56} /><span><strong>{c.name}</strong><small>{c.gives}</small></span></button>)}</div></Field>}
      <Field label="Starting money"><Choice value={level} onChange={setLevel} options={([["easy", "Relaxed"], ["normal", "Normal"], ["hard", "Tight"]] as const).map(([v, t]) => ({ v, t: `${t}, ${money(cash(v))}` }))} /></Field></div></Dialog>;
}
