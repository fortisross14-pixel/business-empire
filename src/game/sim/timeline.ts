// Revenue and margin over time, for one product, a whole brand or the company.
import { DAYS, type S } from "./state";

export type By = "day" | "week" | "month";
const SPAN: Record<By, number> = { day: 30, week: 26, month: 24 };
/** at: the last day of the point, or the month's number. */
export interface Point { at: number; rev: number; margin: number }
const from = (l: Point[]) => { const i = l.findIndex((x) => x.rev || x.margin); return i < 0 ? [] : l.slice(i); };

/** Only finished weeks and months: a running one would always look like a fall. Without ids it is the whole company. */
export function timeline(s: S, ids: string[] | null, by: By): Point[] {
  if (by === "month") return from(s.months.map((m) => {
    if (!ids) { const b = m.books, rev = b.sales + b.deals + b.licences; return { at: m.m, rev, margin: rev - b.cogs - b.fees - b.freight - (b.waste ?? 0) - (b.repairs ?? 0) }; }
    return { at: m.m, rev: ids.reduce((a, id) => a + (m.byProduct[id] ?? 0), 0), margin: ids.reduce((a, id) => a + (m.profitByProduct[id] ?? 0), 0) };
  })).slice(-SPAN.month);
  const all = s.daily ?? [], days = all.map((d, i): Point => { const l = ids ? ids.map((id) => d[id]) : Object.values(d); let rev = 0, margin = 0; for (const x of l) if (x) { rev += x[0]; margin += x[1]; } return { at: s.day - (all.length - 1 - i), rev, margin }; });
  if (by === "day") return from(days).slice(-SPAN.day);
  const weeks: Point[] = []; for (let i = 6; i < days.length; i++) if (days[i].at % 7 === 0) { const w = days.slice(i - 6, i + 1); weeks.push({ at: days[i].at, rev: w.reduce((a, d) => a + d.rev, 0), margin: w.reduce((a, d) => a + d.margin, 0) }); }
  return from(weeks).slice(-SPAN.week);
}
export const sum = (l: Point[]) => l.reduce((a, x) => ({ rev: a.rev + x.rev, margin: a.margin + x.margin }), { rev: 0, margin: 0 });
/** The last thirty days; a save from before the day book shows its last full month instead. */
export const lately = (s: S, ids: string[]) => sum((s.daily?.length ?? 0) < DAYS && s.months.length ? timeline(s, ids, "month").filter((x) => x.at === s.months.at(-1)!.m) : timeline(s, ids, "day"));
