// Business cases: short companies with one clear task. They teach the game, and finishing
// them opens the two long games: entrepreneur first, business angel later.
import { build, createBrand, rentShop, suggestDesign, toggleListing } from "./actions";
import { cat, city, usualPrice, PLAIN, type BrandMark, type CityId, type IndustryId } from "./data";
import { debt, qualityOf, unitCostOf } from "./rules";
import { totalSales } from "./growth";
import { tick } from "./tick";
import { emptyMonth, makePerson, newGame, nid, profitOf, say, zeroKnow, type MadeBy, type Mode, type Product, type S } from "./state";

export interface Case { id: string; name: string; lesson: string; story: string; task: string; industry: IndustryId; /** the day of the year it starts */ from?: number; /** opens on its own, without holding back the cases after it */ aside?: boolean; /** length in days, and the days that earn 3 and 2 stars */ days: number; stars: [number, number]; art: string; now: (s: S) => number; goal: number; unit: "$" | "%" | ""; extra?: (s: S) => string | null; make: () => S }

const lastProfit = (s: S) => { const m = s.months.at(-1); return m ? Math.max(0, profitOf(m.books)) : 0; };
const bestMonth = (s: S) => Math.max(s.month.books.sales, s.months.at(-1)?.books.sales ?? 0);
const base = (id: string, company: string, color: string, ind: IndustryId, seed: number, stage: number, cash: number): S => {
  const s = newGame(company, color, ind, "normal", seed, "case"); s.caseId = id; s.stage = stage; s.cash = cash; s.nextEvent = 120; return s;
};
const brand = (s: S, name: string, color: string, mark: BrandMark, position: string, rep: number, know: number) => { createBrand(s, { name, color, mark, position }); const b = s.brands.at(-1)!; b.rep = rep; for (const c of s.cities) b.know[c] = b.know[c].map(() => know); return b.id; };
/** A product that has been around for a while. */
const product = (s: S, o: { cat: string; name: string; targets: number[]; made: MadeBy; ratio: number; know: number; design?: number[]; material?: number; fresh?: number; stock?: number }): Product => {
  const p: Product = { ...PLAIN, extras: [], id: nid(s, "p"), brandId: s.brands.at(-1)!.id, cat: o.cat, name: o.name, design: o.design ?? suggestDesign(s, o.cat, o.targets), material: o.material ?? 1, targets: o.targets, made: o.made, dev: 0, devAll: 1, price: Math.round(usualPrice(o.cat, 1) * o.ratio * 100) / 100, stock: 0, unitCost: 0, quality: 0, know: zeroKnow(), version: 1, fresh: o.fresh ?? .95, born: 0, launched: 0, cover: 30, active: true, sold: 0, revenue: 0, profit: 0, days: [], share: {} };
  for (const c of s.cities) p.know[c] = p.know[c].map((_, g) => (o.targets.includes(g) ? o.know : o.know * .6));
  p.quality = qualityOf(s, p); p.unitCost = unitCostOf(s, p); p.stock = Math.round((o.stock ?? 20_000) / cat(o.cat).price); s.products.push(p);
  if (o.made?.kind === "factory") { const line = o.made.line; for (const f of s.buildings) for (const l of f.lines) if (l.id === line) l.job = { kind: "product", id: p.id }; }
  return p;
};
const factory = (s: S, plot: number, level: number, name: string, director?: [number, number]) => { const cash = s.cash; s.cash = 1e9; build(s, plot, "factory", level, name); s.cash = cash; const f = s.buildings.at(-1)!; f.ready = 0; if (director) { const p = makePerson(s, "factory"); p.craft = director[0]; p.drive = director[1]; p.trait = ""; p.salary = Math.round((2_600 + ((p.craft + p.drive) / 2) ** 2 * 780) / 100) * 100; s.people.push(p); f.director = p.id; } return f; };
const shop = (s: S, lot: string) => { const cash = s.cash; s.cash = 1e9; s.rivalShops = s.rivalShops.filter((x) => x.lot !== lot); rentShop(s, lot, s.brands[0].id); s.cash = cash; s.shops.at(-1)!.ready = 0; };
const list = (s: S, chain: string, c: CityId = "aurelia") => { const cash = s.cash; s.cash = 1e9; for (const p of s.products) toggleListing(s, chain, p.id, c); s.cash = cash; };
/** The company trades for two months before the player arrives, so there are accounts to read. Then the calendar starts at day 0. */
const begin = (s: S, text: string, before = 60, from = 0): S => {
  const cash = s.cash, id = s.caseId, know = s.brands.map((b) => [{ ...b.know }, b.rep] as const), loans = s.loans.map((l) => l.left); s.caseId = "before"; s.nextEvent = 999; const back = from ? 0 : before; if (from) { s.day = from - before; for (const p of s.products) p.launched = s.day; s.month = emptyMonth(s.day / 30); }
  for (let i = 0; i < before; i++) { s.cash = Math.max(s.cash, cash); tick(s); }
  s.brands.forEach((b, i) => { Object.assign(b.know, know[i][0]); b.rep = know[i][1]; }); s.loans.forEach((l, i) => (l.left = l.amount = loans[i]));
  s.caseId = id; s.cash = cash; s.day = from; s.nextEvent = from + 120; s.offers.forEach((o) => (o.expires -= back)); s.licenceOffers = []; s.months.forEach((m, i) => { m.m = from / 30 + i - s.months.length; m.cash = cash; }); s.month.m = from / 30; const e = s.month; for (const k of Object.keys(e.books) as (keyof typeof e.books)[]) e.books[k] = 0; e.cash = s.cash; s.news = []; say(s, "info", text); return s; };

export const CASES: Case[] = [
  { id: "first", name: "First batch", lesson: "From idea to shelf", industry: "food", art: "cookies", days: 270, stars: [130, 190], unit: "$", goal: 25_000, now: totalSales,
    story: "You have $50,000, a kitchen and a recipe everybody asks for.", task: "Sell $25,000 worth",
    make: () => begin(base("first", "Kitchen Nine", "#e8912d", "food", 7, 0, 50_000), "A supplier can bake it. You decide what, for whom and where.", 0) },
  { id: "unknown", name: "The best cream nobody knows", lesson: "Finding the right people", industry: "beauty", art: "serum", days: 300, stars: [120, 200], unit: "$", goal: 160_000, now: bestMonth,
    story: "Velda makes a wonderful serum. It is in the stores, and nobody has ever heard of it.", task: "Sell $160,000 in one month",
    make: () => { const s = base("unknown", "Velda", "#7a57c2", "beauty", 21, 2, 260_000); brand(s, "Velda", "#7a57c2", "drop", "premium", 38, .02); product(s, { cat: "serum", name: "Velda No. 1", targets: [2, 5], made: { kind: "supplier", id: "atelier9" }, ratio: 1.15, know: .02 }); list(s, "glow"); return begin(s, "The serum is good. Now somebody has to hear about it."); } },
  { id: "workshop", name: "The old toy workshop", lesson: "Factory, director, contracts", industry: "toys", art: "plush", days: 330, stars: [150, 230], unit: "$", goal: 30_000, now: lastProfit,
    story: "Your aunt leaves you a toy workshop. The director has retired and the bear costs too much.", task: "Earn $30,000 in one month",
    make: () => { const s = base("workshop", "Bruin & Daughter", "#8c6239", "toys", 33, 2, 230_000); brand(s, "Bruin", "#8c6239", "shield", "care", 42, .3); const f = factory(s, 1, 0, "The workshop"); product(s, { cat: "plush", name: "Old Bruin", targets: [7], made: { kind: "factory", line: f.lines[0].id }, ratio: 1.55, know: .3, design: [.1, .1, .3, .5], fresh: .5 }); list(s, "playworld"); return begin(s, "Half speed, no director, and a bear few families can pay for."); } },
  { id: "xmas", name: "Sold out by Christmas", lesson: "Stock for the busiest weeks", industry: "toys", art: "doll", from: 240, aside: true, days: 115, stars: [99, 107], unit: "$", goal: 1_350_000, now: (s) => s.months.filter((m) => m.m >= 8).reduce((a, m) => a + m.books.sales, 0) + s.month.books.sales,
    story: "It is 1 September. In December the city buys three times as many toys, and by then no store takes a new delivery.", task: "Sell $1,350,000 before Christmas",
    make: () => { const s = base("xmas", "Button & Bell", "#c9523f", "toys", 64, 2, 150_000); brand(s, "Button & Bell", "#c9523f", "circle", "everyday", 46, .35); product(s, { cat: "plush", name: "Bell Bear", targets: [3, 6], made: { kind: "supplier", id: "makewell" }, ratio: 1, know: .35, stock: 14_000 }); product(s, { cat: "puzzle", name: "Bell Puzzle", targets: [4, 7], made: { kind: "supplier", id: "makewell" }, ratio: 1, know: .3, stock: 14_000 }); list(s, "playworld"); list(s, "bazaar"); return begin(s, "Decide now what fills the shelves in December.", 60, 240); } },
  { id: "debt", name: "Too much, too fast", lesson: "Cash, loans and closing doors", industry: "fashion", art: "denim", days: 600, stars: [300, 450], unit: "$", goal: 700_000, now: (s) => Math.max(0, 700_000 - debt(s)),
    story: "Four shops, two factories and $700,000 of loans. The clothes are fine. The bills are not.", task: "Pay back the whole $700,000",
    make: () => { const s = base("debt", "Fielding", "#2f6fd0", "fashion", 45, 2, 170_000); brand(s, "Fielding", "#2f6fd0", "square", "everyday", 44, .4); const a = factory(s, 1, 1, "Main plant", [3, 3]); factory(s, 2, 0, "Second plant", [1.5, 2]); product(s, { cat: "tshirt", name: "Field Tee", targets: [3, 4], made: { kind: "factory", line: a.lines[0].id }, ratio: 1, know: .4 }); product(s, { cat: "denim", name: "Field Jean", targets: [3, 4], made: { kind: "factory", line: a.lines[1].id }, ratio: 1, know: .3 }); for (const l of ["aurelia-1-2", "aurelia-2-2", "aurelia-0-0", "aurelia-4-0"]) shop(s, l); for (const n of [400_000, 300_000]) s.loans.push({ id: nid(s, "n"), amount: n, left: n, rate: .13 }); return begin(s, "Look at Finance first, then at every shop and factory."); } },
  { id: "flagship", name: "The big window", lesson: "Reputation and flagships", industry: "fashion", art: "handbag", days: 600, stars: [330, 460], unit: "", goal: 64, now: (s) => (s.shops.some((h) => h.format === 2 && h.ready <= s.day) ? Math.max(0, ...s.brands.map((b) => b.rep)) : Math.min(63, Math.max(0, ...s.brands.map((b) => b.rep)))),
    story: "Your bags are good. The rich still walk past them, to Maison Vert.", task: "Reputation 64, with a flagship open", extra: (s) => (s.shops.some((h) => h.format === 2 && h.ready <= s.day) ? null : "No flagship yet"),
    make: () => { const s = base("flagship", "Rue Nine", "#7a2f4b", "fashion", 58, 3, 1_900_000); brand(s, "Rue Nine", "#7a57c2", "diamond", "premium", 36, .2); const f = factory(s, 1, 1, "Atelier", [3, 3]); product(s, { cat: "handbag", name: "Rue Bag", targets: [1, 5], made: { kind: "factory", line: f.lines[0].id }, ratio: 1.2, know: .2 }); list(s, "stylehouse"); return begin(s, "Reputation follows quality, and a flagship lifts it higher."); } },
  { id: "north", name: "Go north", lesson: "A second city", industry: "tech", art: "headphones", days: 540, stars: [270, 400], unit: "$", goal: 260_000, now: (s) => Math.max(s.month.byCity.norhaven ?? 0, s.months.at(-1)?.byCity.norhaven ?? 0),
    story: `Aurelia loves your headphones. ${city("norhaven").name} is bigger, richer and full of rivals.`, task: "Sell $260,000 in one month in Norhaven",
    make: () => { const s = base("north", "Pulse Audio", "#1f8f86", "tech", 71, 3, 1_700_000); brand(s, "Pulse", "#1f8f86", "bolt", "young", 48, .45); const f = factory(s, 1, 1, "Sound works", [3.5, 3]); product(s, { cat: "headphones", name: "Pulse One", targets: [0, 1, 2], made: { kind: "factory", line: f.lines[0].id }, ratio: 1.05, know: .5 }); list(s, "volt"); list(s, "bazaar"); return begin(s, "Same product, new customers, longer roads."); } },
];
export const caseOf = (id: string) => CASES.find((c) => c.id === id);
export const OPENS: Record<Exclude<Mode, "free" | "case">, number> = { founder: 2, angel: 4 };
/** Always two cases to choose from beyond those already solved. */
export const caseOpen = (done: Record<string, number>, i: number) => !!done[CASES[i].id] || CASES.slice(0, i).filter((c) => !done[c.id] && !c.aside).length < 2;
/** Days since the player took over. */
export const caseDay = (s: S) => s.day - (caseOf(s.caseId)?.from ?? 0);
export function checkCase(s: S) {
  const c = caseOf(s.caseId); if (!c) return;
  if (c.now(s) >= c.goal - .5) { s.won = caseDay(s) <= c.stars[0] ? 3 : caseDay(s) <= c.stars[1] ? 2 : 1; say(s, "good", `Case solved: ${c.name}.`); } else if (caseDay(s) >= c.days) s.lost = true;
}
