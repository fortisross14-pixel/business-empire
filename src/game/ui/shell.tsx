import { useEffect, useState } from "react";
import { CITIES, city } from "../sim/data";
import { advice } from "../sim/advice";
import { companyValue } from "../sim/rules";
import { profitOf } from "../sim/state";
import { go, set, useG, type Place } from "../store";
import { sfx } from "../sfx";
import { Btn, Icon, Mark, companyLook, dateOf, money } from "./kit";
import { World } from "./world";
import { Side } from "./side";
import { SHEETS, Sheet } from "./sheets";
import { Dialogs } from "./dialogs";
import { Aim } from "./cases";
import { Guide } from "./Guide";
import { lessonStep } from "./lessons";
import { STAGES, locked as closed } from "../sim/growth";

/** On a phone the bars scroll sideways: keep the chosen button in sight. */
const useInSight = (bar: string, on: unknown) => useEffect(() => { document.querySelector(`${bar} .on`)?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [on]);
export function Top() {
  const g = useG(); useInSight(".places", g.place + g.sheet); const s = g.s!; const last = s.months.at(-1); const pr = last ? profitOf(last.books) : null; const speed = (n: number) => { sfx("click"); set(n ? { paused: false, speed: n } : { paused: !g.paused }); };
  return <header className="top"><button type="button" className="co" onClick={() => set({ dialog: { kind: "goals" } })} title="Goals"><Mark b={companyLook(s)} s={36} /><span style={{ minWidth: 0, textAlign: "left" }}><strong>{s.company}</strong><small>{s.season ? `${STAGES[s.stage].name}` : s.stage < 2 ? STAGES[s.stage].name : `Worth ${money(companyValue(s))}`}</small><small className="when">{dateOf(s.day)}</small></span></button>
    <nav className="places" aria-label="Places">{(["park", ...CITIES.map((c) => c.id)] as Place[]).map((p) => { const lock = p !== "park" && !s.cities.includes(p); return <button type="button" key={p} className={`${g.place === p && !g.sheet ? "on" : ""} ${lock ? closed(s, "city") ? "locked shut" : "locked" : ""}`} aria-current={g.place === p && !g.sheet} onClick={() => { sfx("click"); set({ place: p, sheet: null, select: null }); }}><Icon n={p === "park" ? "park" : lock ? "lock" : "city"} s={18} />{p === "park" ? s.stage < 2 ? "Home" : "My park" : city(p).name}</button>; })}</nav><span className="sp" />
    <button type="button" className="fig hidesm" onClick={() => set({ sheet: "finance" })}><span>Last month</span><strong className={pr === null ? "" : pr < 0 ? "bad" : "good"}>{pr === null ? "–" : money(pr)}</strong></button><button type="button" className="fig" onClick={() => set({ sheet: "finance" })}><span>Cash</span><strong className={s.cash < 0 ? "bad" : ""}>{money(s.cash)}</strong></button>
    <div className="time"><button type="button" className={g.paused ? "on" : ""} aria-label={g.paused ? "Continue" : "Pause"} title="Pause (space)" onClick={() => speed(0)}><Icon n={g.paused ? "play" : "pause"} s={18} /></button>{[1, 2, 3].map((n) => <button type="button" key={n} className={!g.paused && g.speed === n ? "on" : ""} aria-label={`Speed ${n}`} title={`Speed ${n} (key ${n})`} onClick={() => speed(n)}>{n}×</button>)}<span>{dateOf(s.day)}</span></div>
    <button type="button" className="icb" aria-label="News" title="News" onClick={() => set({ dialog: { kind: "news" } })}><Icon n="bell" /></button><button type="button" className="icb" aria-label="Menu" title="Menu" onClick={() => set({ dialog: { kind: "menu" } })}><Icon n="menu" /></button></header>;
}
export function Rail({ tips }: { tips: ReturnType<typeof advice> }) {
  const g = useG(); useInSight(".rail", g.sheet); return <nav className="rail" aria-label="Departments">{Object.entries(SHEETS).filter(([id]) => id !== "ideas" || g.s!.season).map(([id, name]) => { const t = tips.filter((x) => x.dept === id && x.tone !== "idea"); return <button type="button" key={id} data-t={id} className={g.sheet === id ? "on" : ""} aria-current={g.sheet === id} onClick={() => { sfx("click"); set({ sheet: g.sheet === id ? null : id, select: null }); }}><Icon n={id} s={25} />{name}{id === "ideas" && !t.length && (g.s!.ideas ?? 0) > 0 && <span className="dot idea" aria-label={`${g.s!.ideas} ideas`}>{g.s!.ideas}</span>}{t.length > 0 && <span className={`dot ${t.some((x) => x.tone === "bad") ? "bad" : ""}`} aria-label={`${t.length} to look at`}>{t.length}</span>}</button>; })}</nav>;
}
function Coach({ tips }: { tips: ReturnType<typeof advice> }) {
  const [i, setI] = useState(0); const g = useG(); if (g.dialog) return null; const head = <Aim s={g.s!} />; const step = lessonStep(g.s!); if (step && step.ok !== "Finish the lesson") return <section className="coach" aria-label="Your task">{head}</section>;
  if (!tips.length) return <section className="coach" aria-label="Next step">{head}<h3>Nothing needs you now</h3><p>{g.paused ? "Let time run and watch the sales." : "Sales are coming in."}</p>{g.paused && <Btn kind="main" icon="play" onClick={() => { sfx("click"); set({ paused: false }); }}>Let time run</Btn>}</section>;
  const t = tips[i % tips.length];
  if (g.paused && t.tone === "idea" && i === 0) return <section className="coach" aria-label="Next step">{head}<h3>{g.s!.day ? "Time is stopped" : "Everything is set"}</h3><p>{g.s!.day ? "Look around as long as you like." : "Start the clock and watch the first days."}</p><div className="row"><Btn kind="main" icon="play" onClick={() => { sfx("click"); set({ paused: false }); }}>Let time run</Btn><Btn kind="quiet" small onClick={() => setI(tips.length)}>Show ideas</Btn></div></section>;
  return <section className={`coach t-${t.tone}`} aria-label="Next step">{head}<h3>{t.title}</h3><p>{t.line}</p><div className="row"><Btn kind="main" onClick={() => go(t.go)}>{t.button}</Btn>{tips.length > 1 && <Btn kind="quiet" small onClick={() => setI(i + 1)}>{(i % tips.length) + 1} of {tips.length}, next</Btn>}</div></section>;
}
export function Game() {
  const g = useG(); const s = g.s!; const tips = advice(s);
  return <><Top /><Rail tips={tips} /><World />{!g.sheet && <div className="world" style={{ pointerEvents: "none", zIndex: 6 }}><div style={{ pointerEvents: "auto" }}><Coach key={tips[0]?.id} tips={tips} /></div></div>}{!g.sheet && <Side />}{g.sheet && <Sheet id={g.sheet} />}<Dialogs /><Guide />
    <div className={`toasts ${g.sheet ? "low" : ""}`} role="status">{g.toasts.map((t) => <div key={t.id} className={t.tone}>{t.text}</div>)}</div></>;
}
