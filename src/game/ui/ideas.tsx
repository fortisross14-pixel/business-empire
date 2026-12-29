// Ideas: the playbook, what customers wish for, and what rivals prepare.
import { useState } from "react";
import { INDUSTRIES, SEGS, cat, type IndustryId } from "../sim/data";
import { answers, wishName } from "../sim/launch";
import { PLAYS, ROWS, knowsPlay, learn } from "../sim/playbook";
import { STAGES } from "../sim/growth";
import type { S } from "../sim/state";
import { act } from "../store";
import { Moves } from "./board";
import { Btn, Choice, Icon, Seg } from "./kit";

export function Wishes({ s, ind }: { s: S; ind: IndustryId }) {
  const l = s.wishes![ind], mine = s.products.filter((p) => p.active && cat(p.cat).industry === ind);
  return <div className="wishes">{SEGS.map((g, i) => { const w = l[i], by = w.known && mine.find((p) => answers(p, w.k)); return <div key={g.id} className={!w.known ? "q" : by ? "yes" : ""}><Seg i={i} /><strong>{w.known ? wishName(w.k, ind) : "Not heard yet"}</strong><small>{by ? `${by.name} has it` : w.known ? "Nobody offers it" : ""}</small></div>; })}</div>;
}
export function Ideas({ s }: { s: S }) {
  const inds = [...new Set([...s.products.filter((p) => p.active).map((p) => cat(p.cat).industry), s.industry])]; const [ind, setInd] = useState<IndustryId>(inds[0]);
  return <div className="in"><div className="cols c21"><div className="card" style={{ gap: 16 }}><header><div><h3>Playbook</h3><small>Every play is a new thing you can do. Learned once, yours for good.</small></div><strong className="bulbs"><Icon n="bulb" s={24} />{s.ideas}</strong></header>
      <div className="book">{ROWS.map((r, i) => <div key={r} className="stack"><h4>{r}</h4>{PLAYS.filter((p) => p.row === i).map((p) => { const have = knowsPlay(s, p.id), shut = s.stage < p.stage, can = !have && !shut && (s.ideas ?? 0) >= p.ideas; return <div key={p.id} data-t={"play-" + p.id} className={`play ${have ? "have" : shut ? "shut" : ""}`}><span className="gic"><Icon n={have ? "check" : shut ? "lock" : p.icon} s={24} /></span><span><strong>{p.name}</strong><small>{p.line}</small></span>{have ? <small className="where">{p.where}</small> : <Btn small kind={can ? "main" : ""} disabled={!can} onClick={() => act((x) => learn(x, p.id, (n) => STAGES[n].name), "good")}>{shut ? `From “${STAGES[p.stage].name}”` : `${p.ideas} ideas`}</Btn>}</div>; })}</div>)}</div>
      <small>Ideas come from right guesses, hits, kept plans and the first rival you stop each season. New versions can use them on launch day.</small></div>
    <div className="stack" style={{ gap: 16 }}><div className="card"><h3>What rivals prepare</h3><Moves s={s} /></div><div className="card"><div><h3>What people wish for</h3><small>Put it in a product and that group falls for it.</small></div>{inds.length > 1 && <Choice value={ind} onChange={setInd} options={inds.map((i) => ({ v: i, t: INDUSTRIES.find((x) => x.id === i)!.name }))} />}<Wishes s={s} ind={ind} /></div></div></div></div>;
}
