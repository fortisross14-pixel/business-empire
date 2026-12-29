import { useState } from "react";
import { BRAND_COLORS, BRAND_MARKS, CATEGORIES, FACTORY, PARK, POSITIONS, ROLES, SEGS, TRAITS, type BrandMark, type ParkKind, type Role } from "../sim/data";
import { SEARCH_COST, build, buildDays, createBrand, hire, rename, search } from "../sim/actions";
import { CHAPTERS, GOALS, rewardOf } from "../sim/goals";
import { STAGES, locked } from "../sim/growth";
import { companyValue, person } from "../sim/rules";
import type { S } from "../sim/state";
import { bustShot, parkShot, productShot } from "../render/thumbs";
import { G, act, choose, closeCase, leave, openCase, saveNow, set, setting, takeOver, useG } from "../store";
import { ProductWizard } from "./wizard";
import { Aim, Brief, CaseEnd, Grown } from "./cases";
import { toFile } from "../save";
import { sfx } from "../sfx";
import { Btn, Choice, Dialog, Field, Icon, Mark, Pic, Stars, companyLook, dateOf, money } from "./kit";

const close = () => set({ dialog: null });
export function Dialogs() {
  const g = useG(); const s = g.s!; const d = g.dialog;
  if (g.saveState === "newer") return <Dialog title="This company is open in another tab" sub="That tab has played further, so this one has stopped saving." wide={520} foot={<><Btn onClick={() => set({ screen: "home", s: null, saveState: "" })}>Main menu</Btn><Btn kind="main" onClick={() => void takeOver()}>Load the newer game here</Btn></>}><span /></Dialog>;
  if (s.over) return <Over s={s} />;
  if (s.won || s.lost) return <CaseEnd s={s} />;
  if (s.event) return <Event s={s} />;
  if (s.grew) return <Grown s={s} />;
  if (!d) return null;
  switch (d.kind) {
    case "brand": return <NewBrand s={s} />; case "build": return <Build s={s} plot={d.plot} only={d.only} />; case "hire": return <Hire s={s} role={d.role} factory={d.factory} />; case "product": return <ProductWizard key={d.id ?? "new"} s={s} line={d.line} edit={d.id} />; case "goals": return <Goals s={s} />; case "news": return <News s={s} />; case "menu": return <Menu />; case "brief": return <Brief s={s} />; case "rename": return <Rename id={d.id} name={d.name} />;
  } return null;
}

function NewBrand({ s }: { s: S }) {
  const [name, setName] = useState(s.brands.length ? "" : s.company); const [color, setColor] = useState(s.brands.length ? BRAND_COLORS[s.brands.length % 10] : s.color); const [mark, setMark] = useState<BrandMark>("circle"); const [pos, setPos] = useState("everyday"); const best = POSITIONS.find((p) => p.id === pos)!; const likes = best.fit.map((f, i) => [f, i] as const).sort((a, b) => b[0] - a[0]);
  const demo = CATEGORIES.find((c) => c.industry === s.industry)!; const look = { name: name || "?", color, mark };
  return <Dialog title={s.brands.length ? "New brand" : "Create your brand"} onClose={close} wide={900} foot={<><span className="grow note">{s.brands.length ? "A new brand costs $60k and starts unknown." : "Your first brand is free."}</span><Btn kind="main" disabled={!name.trim()} onClick={() => act((x) => createBrand(x, { name, color, mark, position: pos }), "good") && close()}>Create brand</Btn></>}>
    <div className="cols" style={{ gridTemplateColumns: "230px 1fr", gap: 24 }}><div className="stack" style={{ background: "#e6efec", borderRadius: 14, padding: 14, justifyItems: "center" }}><Mark b={look} s={84} /><h3>{name || "Your brand"}</h3><Pic id={name.slice(0, 1) + color + mark} make={() => productShot(demo.id, look)} w={180} h={160} /></div>
      <div className="stack" style={{ gap: 15 }}><Field label="Name"><input type="text" autoFocus maxLength={16} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Logo"><div className="row wrap"><div className="swatches">{BRAND_MARKS.map((m) => <button type="button" key={m} aria-label={m} aria-pressed={m === mark} className={m === mark ? "on" : ""} onClick={() => setMark(m)}><Mark b={{ ...look, mark: m }} s={30} /></button>)}</div><div className="swatches">{BRAND_COLORS.map((c) => <button type="button" key={c} aria-label={`Color ${c}`} aria-pressed={c === color} className={c === color ? "on" : ""} style={{ background: c }} onClick={() => setColor(c)} />)}</div></div></Field>
        <Field label="What it stands for" hint={<>Liked by {likes.slice(0, 2).map(([, i]) => SEGS[i].name.toLowerCase()).join(" and ")}, less by {SEGS[likes.at(-1)![1]].name.toLowerCase()}</>}><div className="grid3">{POSITIONS.map((p) => <button type="button" key={p.id} className={`pick ${pos === p.id ? "on" : ""}`} aria-pressed={pos === p.id} onClick={() => { sfx("click"); setPos(p.id); }}><span><strong>{p.name}</strong><small>{p.line}</small></span></button>)}</div></Field></div></div></Dialog>;
}

function Build({ s, plot, only }: { s: S; plot: number; only?: ParkKind }) {
  const has = (k: ParkKind) => s.buildings.some((b) => b.kind === k); const [kind, setKind] = useState<Exclude<ParkKind, "hq">>((only as any) ?? "factory"); const [lv, setLv] = useState(0); const co = companyLook(s);
  const levels = kind === "factory" ? FACTORY.map((f, i) => ({ name: f.name, cost: f.invest, up: f.upkeep, lines: [`Machines give ${f.machines} quality`, `${f.lines} production line${f.lines > 1 ? "s" : ""}, ${money(f.out)} of goods a day each`], i })) : PARK[kind].levels.map((l, i) => ({ name: l.name, cost: PARK[kind].levels.slice(0, i + 1).reduce((a, x) => a + x.cost, 0), up: l.upkeep, lines: [l.gives], i }));
  const lockOf = (i: number) => locked(s, kind === "factory" ? "factory:" + i : kind); const L = levels[Math.min(lv, levels.length - 1)]; const no = lockOf(L.i); const poor = !no && s.cash < L.cost;
  return <Dialog title="What do you want to build here?" sub={kind === "factory" ? "How much you invest decides how good your products can be." : PARK[kind].line + "."} onClose={close} wide={1060} foot={<><span className="grow">{L.name}: {buildDays(kind, L.i)} days to build, then {money(L.up)} a month. <span className={poor ? "bad" : "note"}>{no ? no + "." : poor ? "Not enough cash." : `Leaves you ${money(s.cash - L.cost)}.`}</span></span><Btn kind="main" disabled={poor || !!no} onClick={() => act((x) => build(x, plot, kind, L.i), "build") && close()}>Invest {money(L.cost)}</Btn></>}>
    <div className="stack" style={{ gap: 16 }}><Choice value={kind} onChange={(k) => { setKind(k); setLv(0); }} options={(["factory", "warehouse", "lab", "studio"] as const).map((k) => ({ v: k, t: k === "factory" ? "Factory" : PARK[k].name, off: k !== "factory" && has(k), title: k !== "factory" && has(k) ? "You already have one: upgrade it" : undefined }))} />
      <div className={kind === "factory" ? "grid4" : "grid3"}>{levels.map((l) => <button type="button" key={l.i} className={`pick v ${l.i === L.i ? "on" : ""}`} aria-pressed={l.i === L.i} onClick={() => { sfx("click"); setLv(l.i); }}><Pic id={kind + l.i + co.color + co.name} make={() => parkShot(kind, l.i, co, s.industry)} w={230} h={150} /><span><strong style={{ fontSize: 17 }}>{l.name}</strong><strong className={s.cash < l.cost ? "bad" : ""} style={{ fontSize: 20 }}>{money(l.cost)}</strong>{lockOf(l.i) && <small className="bad" style={{ display: "block" }}>{lockOf(l.i)}</small>}{l.lines.map((t) => <small key={t} style={{ display: "block", marginTop: 4 }}>{t}</small>)}</span></button>)}</div></div></Dialog>;
}

export function Hire({ s, role, factory }: { s: S; role: Role; factory?: string }) {
  const list = s.candidates.filter((c) => c.role === role); const fs = s.buildings.filter((b) => b.kind === "factory"); const [f, setF] = useState(factory ?? fs.find((x) => !x.director)?.id ?? fs[0]?.id); const now = role === "factory" ? person(s, fs.find((x) => x.id === f)?.director) : person(s, s.chiefs[role]);
  return <Dialog title={role === "factory" ? "Hire a factory director" : `Hire a ${ROLES[role].name.toLowerCase()}`} sub={role === "factory" ? "Quality stars make better products. Speed stars make more of them, cheaper." : ROLES[role].line + "."} onClose={close} wide={960} foot={<><span className="grow note">{now ? `Replaces ${now.name}. ` : ""}New people apply every month. A better reputation attracts better ones.</span><Btn onClick={() => act(search)}>Find others now, {money(SEARCH_COST)}</Btn></>}>
    <div className="stack">{role === "factory" && fs.length > 1 && <Choice label="Factory" value={f} onChange={setF} options={fs.map((x) => ({ v: x.id, t: `${x.name}${x.director ? "" : " (nobody)"}` }))} />}
      <div className="grid4">{list.map((c) => <div key={c.id} className="card" style={{ padding: 13, textAlign: "left" }}><span className="pic face" style={{ width: "100%", height: 128 }}><Pic id={c.look + role} make={() => bustShot(c.look, role)} w={128} h={128} /></span><strong>{c.name}</strong>
        <div className="stack" style={{ gap: 4 }}><div className="row sb"><small>{role === "factory" ? "Quality" : "Skill"}</small><Stars v={c.craft} /></div>{role === "factory" && <div className="row sb"><small>Speed</small><Stars v={c.drive} label="Speed" /></div>}</div>
        <small style={{ minHeight: 38 }}>{c.trait ? <><b>{TRAITS[c.trait].name}.</b> {TRAITS[c.trait].line}</> : "No special talent"}</small><strong>{money(c.salary)} <small>a month</small></strong><Btn kind="main" small onClick={() => act((x) => hire(x, c.id, f), "good") && close()}>Hire</Btn></div>)}</div></div></Dialog>;
}


function Goals({ s }: { s: S }) { if (s.caseId) return <Brief s={s} />; return <Dialog title="Goals" sub={`${s.goals.length} of ${GOALS.length} reached. ${s.company} is worth ${money(companyValue(s))}.`} onClose={close} wide={980}><div className="stages">{STAGES.map((t, i) => <div key={t.name} className={i === s.stage ? "on" : i < s.stage ? "was" : ""}><strong>{t.name}</strong><small>{i <= s.stage ? t.line : t.need}</small></div>)}</div><Aim s={s} /><div className="grid4" style={{ marginTop: 18 }}>{CHAPTERS.map((c, i) => <div className="stack" key={c}><h3>{c}</h3>{GOALS.filter((g) => g.chapter === i).map((g) => { const ok = s.goals.includes(g.id); return <div key={g.id} className="row" style={{ alignItems: "flex-start", opacity: ok ? .7 : 1 }}><span style={{ width: 24, height: 24, flex: "none", borderRadius: 7, display: "grid", placeItems: "center", background: ok ? "#2f9360" : "#dde6e5", color: "#fff" }}>{ok && <Icon n="check" s={15} />}</span><span><strong style={{ lineHeight: 1.2, display: "block" }}>{g.name}</strong><small>{g.line}{g.reward && !ok ? `. Bonus ${money(rewardOf(s, g))}` : ""}</small></span></div>; })}</div>)}</div></Dialog>; }
function News({ s }: { s: S }) { return <Dialog title="News" onClose={close} wide={620}><div className="news">{s.news.map((n, i) => <div key={i} className={n.tone}><small>{dateOf(n.day)}</small><span>{n.text}</span></div>)}</div></Dialog>; }
function Rename({ id, name }: { id: string; name: string }) { const [n, setN] = useState(name); return <Dialog title="Rename" onClose={close} wide={420} foot={<Btn kind="main" onClick={() => { act((x) => rename(x, id, n)); close(); }}>Save name</Btn>}><input type="text" autoFocus aria-label="Name" maxLength={24} value={n} onChange={(e) => setN(e.target.value)} /></Dialog>; }
function Event({ s }: { s: S }) { const e = s.event!; return <Dialog title={e.title} wide={640}><div className="evt"><div className="ic"><Icon n={e.art} s={52} /></div><p style={{ fontSize: 17 }}>{e.text}</p><div className="opts">{e.options.map((o, i) => <button type="button" key={i} className="pick" onClick={() => choose(i)}><span><strong>{o.label}</strong><small>{o.effect}</small></span></button>)}</div></div></Dialog>; }
function Over({ s }: { s: S }) { return <Dialog title={`${s.company} is bankrupt`} sub={`You lasted until ${dateOf(s.day)} and sold ${Math.round(s.products.reduce((a, p) => a + p.sold, 0)).toLocaleString("en-US")} products.`} wide={520} foot={s.caseId ? <><Btn onClick={closeCase}>Main menu</Btn><Btn kind="main" onClick={() => openCase(s.caseId)}>Try again</Btn></> : <Btn onClick={() => leave()}>Main menu</Btn>}><p>Most companies fail because running costs grow before sales do. Start with one product and a few chosen customers.</p></Dialog>; }

function Menu() {
  const g = useG(); const [msg, setMsg] = useState("");
  return <Dialog title="Menu" onClose={close} wide={560}><div className="stack" style={{ gap: 16 }}><div className="card"><div className="row sb"><span><strong>{g.saveState === "failed" ? <span className="bad">Saving does not work right now</span> : g.saved ? `Saved at ${new Date(g.saved).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Not saved yet"}</strong><br /><small>{msg || (g.saveState === "failed" ? "Save to a file to be safe." : "Saves by itself on this device.")}</small></span><Btn onClick={async () => { setMsg("Saving…"); const r = await saveNow(true); setMsg(r === "ok" ? "Saved and checked." : r === "newer" ? "A newer game is open in another tab." : "Saving failed. Use Save to file."); }}>Save now</Btn></div><div className="row"><Btn small onClick={() => toFile(g.s!, g.cases)}>Save to file</Btn><Btn small onClick={leave}>Save and go to main menu</Btn></div></div><Settings /></div></Dialog>;
}
export function Settings() {
  const g = useG(); const [st, setSt] = useState(""); const [busy, setBusy] = useState(false);
  const check = async () => { setBusy(true); setSt("Looking…"); try { const c = new AbortController(); const t = setTimeout(() => c.abort(), 8000); const r = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store", signal: c.signal }); clearTimeout(t); if (!r.ok) throw 0; const v = await r.json(); if (v.n <= __BUILD__.n) setSt("You already have the newest version."); else { if (G.s) { setSt(`Version ${v.n} found. Saving first…`); if ((await saveNow(true)) !== "ok") { setSt("Your game could not be saved, so nothing was refreshed. Save to a file first."); setBusy(false); return; } } setSt(`Loading version ${v.n}…`); location.replace(`${location.pathname}?v=${v.n}`); } } catch { setSt("Could not check. Is there internet?"); } setBusy(false); };
  const row = (k: "sound" | "calm" | "big", name: string, on: string, off: string) => <div className="row sb"><strong>{name}</strong><Choice value={g.settings[k] ? 1 : 0} onChange={(v) => setting({ [k]: !!v })} options={[{ v: 1, t: on }, { v: 0, t: off }]} /></div>;
  return <div className="stack">{row("sound", "Sounds", "On", "Off")}{row("big", "Text size", "Large", "Normal")}{row("calm", "Movement in the city", "Still", "Lively")}<div className="row sb" style={{ borderTop: "1px solid var(--line)", paddingTop: 12 }}><span><strong>Version {__BUILD__.n}</strong><br /><small role="status">{st || __BUILD__.date}</small></span><Btn disabled={busy} onClick={() => void check()}>Look for a newer version</Btn></div></div>;
}
