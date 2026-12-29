// How a company grows up: four stages, and what each one opens. A founder starts at the
// kitchen table; a company with a business angel starts one step before the top.
import { contact } from "./contacts";
import type { S } from "./state";

export interface Stage { name: string; line: string; opens: string[]; need: string; goal: number; now: (s: S) => number }
const month = (s: S) => Math.max(s.month.books.sales, s.months.at(-1)?.books.sales ?? 0);
export const totalSales = (s: S) => s.months.reduce((a, m) => a + m.books.sales, 0) + s.month.books.sales + s.earlier;
/** need and goal describe the way INTO the stage. */
export const STAGES: Stage[] = [
  { name: "Kitchen table", line: "One idea and a small account", need: "", goal: 0, now: () => 0, opens: ["One simple product, made by a supplier", "Bazaar.net, a web shop, a boutique", "Social media and influencers"] },
  { name: "Start-up", line: "People are buying", need: "Sell $60,000 in total", goal: 60_000, now: totalSales, opens: ["A second product, and skilled ones", "ValueMart and the specialist chains", "Bigger stores, magazines and billboards", "Better suppliers, lending your name"] },
  { name: "Small company", line: "Time for a real address", need: "Sell $90,000 in one month", goal: 90_000, now: month, opens: ["Your own factory", "Chiefs, a second city, investors", "Making things for others", "Expert products, Grand & Co, television"] },
  { name: "Company", line: "The whole world is open", need: "Sell $350,000 in one month", goal: 350_000, now: month, opens: ["Modern plants and gigafactories", "Flagship stores", "Takeovers, once you have the idea"] },
  { name: "Group", line: "Rivals watch every step you take", need: "Sell $1,200,000 in one month", goal: 1_200_000, now: month, opens: ["Three rivals at a time come after you", "Handing over is worth 6 stars"] },
];
const NEED: Record<string, number> = {
  "chain:valuemart": 1, "chain:glow": 1, "chain:playworld": 1, "chain:freshly": 1, "chain:stylehouse": 1, "chain:volt": 1, "chain:grandco": 2,
  "shop:1": 1, "shop:2": 3, "media:press": 1, "media:street": 1, "media:promo": 1, "media:tv": 2, "supplier:atelier9": 1, "tier:2": 1, "tier:3": 2, licences: 1,
  "factory:0": 2, "factory:1": 2, "factory:2": 3, "factory:3": 3, warehouse: 2, lab: 2, studio: 2, hq: 2, land: 2, chiefs: 2, contracts: 2, city: 2, investors: 2, brand: 2,
};
export const stageFor = (what: string) => NEED[what] ?? 0;
/** Why something is not open yet, or null when it is. */
export const locked = (s: S, what: string): string | null => (s.stage >= stageFor(what) || s.contacts?.some((c) => contact(c)?.opens?.includes(what)) ? null : `Opens at stage “${STAGES[stageFor(what)].name}”`);
/** Young companies do things themselves: development, studies and courses cost them less. */
export const SMALL = [.5, .7, 1, 1, 1];
export function checkStage(s: S): boolean { const n = STAGES[s.stage + 1]; if (!n || (s.stage === 3 && !s.season) || n.now(s) < n.goal) return false; s.stage++; s.grew = s.stage; return true; }
