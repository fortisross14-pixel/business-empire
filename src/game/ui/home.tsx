import { useEffect, useMemo, useRef, useState } from "react";
import { BRAND_COLORS, INDUSTRIES, type IndustryId } from "../sim/data";
import { START_CASH, newGame, type S } from "../sim/state";
import { begin, loadAuto, set, start, toast, useG } from "../store";
import { fromFile, toFile, type Save } from "../save";
import { productShot } from "../render/thumbs";
import { Btn, Choice, Dialog, Field, Pic, dateOf } from "./kit";
import { World } from "./world";
import { Settings } from "./dialogs";

const DEMO: S = (() => { const s = newGame("Aurea", "#1f8f86", "beauty", "normal", 4); s.brands.push({ id: "b", name: "Aurea", color: "#1f8f86", mark: "leaf" } as S["brands"][number]); s.shops = [["1-4", 2], ["4-2", 1], ["0-0", 0], ["4-0", 0]].filter(([l]) => !s.rivalShops.some((r) => r.lot === `aurelia-${l}`)).map(([l, f], i) => ({ id: "s" + i, lot: `aurelia-${l}`, brandId: "b", format: f as number, products: [], ready: 0, takings: 0, profit: 0, month: 0, last: 0, lastProfit: 0 })); return s; })();
// Asked before the 3D view starts, so the menu knows straight away whether there is a game to continue.
let early: ReturnType<typeof loadAuto> | null = loadAuto();
const NAMES = ["Aurea", "Northwind", "Bellamy", "Solara", "Kinfolk", "Maren & Co", "Lumen", "Oakhart"];
export function Home() {
  const g = useG(); const [save, setSave] = useState<Save | null | undefined>(); const [slow, setSlow] = useState(false); const [dlg, setDlg] = useState<"" | "new" | "settings" | "sure">(""); const file = useRef<HTMLInputElement>(null);
  const look = async () => { setSlow(false); const r = await (early ?? loadAuto()); early = null; if (r.ok) setSave(r.save); else setSlow(true); }; useEffect(() => { void look(); }, []);
  return <div className="home"><World demo={DEMO} /><main className="panel"><h1>Business Empire</h1><p>Build the factory, create the brand, win the city.</p><div className="menu">
    {save && <Btn kind="main" icon="play" onClick={() => start(save.s)}>Continue<small>{save.s.company}, {dateOf(save.s.day)}</small></Btn>}
    {save === undefined && !slow && <Btn disabled>Looking for your saved game…</Btn>}{slow && <Btn icon="alert" onClick={look}>Your saves are slow to open. Try again</Btn>}
    <Btn kind={save === null ? "main" : ""} icon="plus" disabled={save === undefined && !slow} onClick={() => setDlg(save || slow ? "sure" : "new")}>New company</Btn>
    <Btn icon="up" onClick={() => file.current!.click()}>Open a saved file</Btn><Btn icon="menu" onClick={() => setDlg("settings")}>Settings and version</Btn>
    <Btn icon="park" onClick={() => { location.hash = "classic"; location.reload(); }}>Classic edition<small>the old 2.3 game</small></Btn></div>
    <div className="foot"><span>Version {__BUILD__.n}, {__BUILD__.date}</span><span>Laptop or tablet</span></div>
    <input ref={file} type="file" accept=".json,application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; const s = await fromFile(f); if (s) start(s); else toast("bad", "That file is not a Business Empire save."); }} /></main>
    <div className="toasts" role="status">{g.toasts.map((t) => <div key={t.id} className={t.tone}>{t.text}</div>)}</div>
    {dlg === "new" && <NewGame onClose={() => setDlg("")} />}
    {dlg === "sure" && <Dialog title="Start a new company?" sub={save ? `This replaces ${save.s.company}. Save it to a file first to keep it.` : "Your saves have not opened yet. If there is an older company, it would be replaced."} onClose={() => setDlg("")} wide={520} foot={<><Btn onClick={() => setDlg("")}>Go back</Btn>{save && <Btn onClick={() => { toFile(save.s); }}>Save to file</Btn>}<Btn kind="main" onClick={() => setDlg("new")}>New company</Btn></>}><span /></Dialog>}
    {dlg === "settings" && <Dialog title="Settings" onClose={() => setDlg("")} wide={560}><Settings /></Dialog>}</div>;
}
function NewGame({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState(() => NAMES[Math.floor(Math.random() * NAMES.length)]); const [color, setColor] = useState(BRAND_COLORS[4]); const [ind, setInd] = useState<IndustryId>("beauty"); const [level, setLevel] = useState<S["level"]>("normal"); const b = useMemo(() => ({ name: "Aurea", color, mark: "circle" as const }), [color]);
  const pic: Record<IndustryId, string> = { beauty: "moisturizer", toys: "plush", food: "cookies", fashion: "handbag", tech: "headphones" };
  return <Dialog title="New company" onClose={onClose} wide={860} foot={<><span className="grow note">You can enter other industries later.</span><Btn kind="main" icon="right" disabled={!name.trim()} onClick={() => { begin(name.trim(), color, ind, level); set({ paused: true }); }}>Open for business</Btn></>}>
    <div className="stack" style={{ gap: 18 }}><div className="cols c2"><Field label="Company name"><input type="text" maxLength={18} value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label="Company color"><div className="swatches">{BRAND_COLORS.map((c) => <button type="button" key={c} aria-label={`Color ${c}`} aria-pressed={c === color} className={c === color ? "on" : ""} style={{ background: c }} onClick={() => setColor(c)} />)}</div></Field></div>
      <Field label="First industry"><div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10 }}>{INDUSTRIES.map((i) => <button type="button" key={i.id} className={`pick v ${ind === i.id ? "on" : ""}`} aria-pressed={ind === i.id} onClick={() => setInd(i.id)}><Pic id={i.id + color} make={() => productShot(pic[i.id], b)} w={140} h={112} /><span><strong>{i.name}</strong><small>{i.line}</small></span></button>)}</div></Field>
      <Field label="Starting money"><Choice value={level} onChange={setLevel} options={[{ v: "easy", t: `Relaxed, $${START_CASH.easy / 1e6}M` }, { v: "normal", t: `Normal, $${START_CASH.normal / 1e6}M` }, { v: "hard", t: `Tight, $${(START_CASH.hard / 1e6).toFixed(2)}M` }]} /></Field></div></Dialog>;
}
