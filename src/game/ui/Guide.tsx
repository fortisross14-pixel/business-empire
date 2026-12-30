import { useEffect, useRef, useState } from "react";
import { G, dirty, set, useG } from "../store";
import { sfx } from "../sfx";
import { LESSONS, guide, lessonStep } from "./lessons";
import { Btn } from "./kit";

type Box = { x: number; y: number; w: number; h: number };
const PAD = 6, BOX = ".dialog .body, .sheet > .in, .side .in, .rail, .places";
/** Where the target is on the screen, without the part that is scrolled out of view. */
function find(sel: string): Box | null {
  const e = document.querySelector<HTMLElement>(`.be3 ${sel}`); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null;
  const c = e.closest(BOX)?.getBoundingClientRect(); const x = Math.max(r.left, c?.left ?? 0, 0), y = Math.max(r.top, c?.top ?? 0, 0), x2 = Math.min(r.right, c?.right ?? innerWidth, innerWidth), y2 = Math.min(r.bottom, c?.bottom ?? innerHeight, innerHeight);
  const z = (e as { currentCSSZoom?: number }).currentCSSZoom ?? 1; return x2 - x < 4 || y2 - y < 4 ? null : { x: x / z, y: y / z, w: (x2 - x) / z, h: (y2 - y) / z };
}
/** With large text the game is enlarged as a whole, so the size of the window counts for less. */
const big = () => (G.settings.big ? 1.12 : 1); const wide = () => Math.min(320, innerWidth / big() - 24);
/** Beside the target if there is room, never on top of a small one. */
function place(b: Box | null, h: number): { left: number; top: number } {
  const vw = innerWidth / big(), vh = innerHeight / big(), m = 12, W = wide(), g = PAD + 14; const mid = (v: number, s: number, max: number) => Math.max(m, Math.min(max - s - m, v));
  if (!b) return { left: (vw - W) / 2, top: vh - h - 24 };
  const cy = mid(b.y + b.h / 2 - h / 2, h, vh), cx = mid(b.x + b.w / 2 - W / 2, W, vw);
  if (b.x + b.w + g + W + m <= vw) return { left: b.x + b.w + g, top: cy };
  if (b.y + b.h + g + h + m <= vh) return { left: cx, top: b.y + b.h + g };
  if (b.y - g - h >= m) return { left: cx, top: b.y - g - h };
  if (b.x - g - W >= m) return { left: b.x - g - W, top: cy };
  return { left: vw - W - m * 2, top: vh - h - m * 2 };
}
export function Guide() {
  const g = useG(); const s = g.s!; const busy = !!s.event || !!s.grew || s.won > 0 || s.lost || s.over || g.saveState === "newer" || ["brief", "menu", "news", "goals"].includes(g.dialog?.kind);
  const before = s.lesson; const p = busy ? null : guide(s, g); const step = lessonStep(s); const all = LESSONS[s.caseId]; const card = useRef<HTMLElement>(null); const [box, setBox] = useState<Box | null>(null); const [h, setH] = useState(150);
  useEffect(() => { if (before !== undefined && before >= 0) dirty(); }, [s.lesson]);
  // Reading never costs days.
  useEffect(() => { if (p && step && !step.run && !step.launch && !G.paused) set({ paused: true }); }, [s.lesson, !!p]);
  useEffect(() => {
    if (!p) return; let on = true, key = "", seen = false;
    const look = () => {
      if (!on) return; requestAnimationFrame(look); const e = document.querySelector<HTMLElement>(`.be3 ${p.at}`);
      if (e && !seen) { seen = true; const c = e.closest(BOX)?.getBoundingClientRect(), r = e.getBoundingClientRect(); if (c && (r.top < c.top || r.bottom > c.bottom || r.left < c.left - 1 || r.right > c.right + 1)) e.scrollIntoView({ block: r.height > c.height ? "start" : "center", inline: "nearest" }); }
      const b = find(p.at); const k = b ? [b.x, b.y, b.w, b.h].map(Math.round).join() : ""; if (k !== key) { key = k; setBox(b); } const n = card.current?.offsetHeight; if (n) setH(n);
    }; look(); return () => { on = false; };
  }, [p?.at, s.lesson]);
  if (!p) return null; const pos = place(box, h); const next = () => { sfx("click"); s.lesson!++; if (s.lesson! >= all.length) s.lesson = -1; dirty(); set({}); };
  return <>{box && <div className="ring" aria-hidden="true" style={{ left: box.x - PAD, top: box.y - PAD, width: box.w + PAD * 2, height: box.h + PAD * 2 }} />}
    <section className="guide" ref={card} aria-label="Lesson" aria-live="polite" style={{ ...pos, width: wide() }}><h3>{p.title}</h3><p>{p.line}</p><div className="row sb">{s.lesson! < all.length - 1 && <button type="button" className="off" onClick={() => { sfx("click"); s.lesson = -1; dirty(); set({}); }}>Stop the lesson</button>}<small>{s.lesson! + 1} of {all.length}</small>{p.ok && <Btn kind="main" small onClick={next}>{p.ok}</Btn>}</div></section></>;
}
