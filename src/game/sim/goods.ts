// Every type of goods has one rule of its own, and one decision that goes with it:
// food goes off, toys live on Christmas, skincare lives on regulars, fashion on new collections, electronics come back for repair.
import { SEGS, STYLES, cat, cityGroup, type CityId } from "./data";
import { chief, madeByFactory, parkLevel, redesignCost, unitsPerDay, usual } from "./rules";
import { clamp, earn, say, type Brand, type Product, type S } from "./state";

export const typeOf = (p: Pick<Product, "cat">) => cat(p.cat).industry;
/** The same number between 0 and 1 for the same question, without touching the dice of the game. */
const fixed = (seed: number, a: number, b = 0) => { let h = Math.imul(seed ^ Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b), 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const word = (t: string) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
const of = (s: S, id: string) => s.products.find((p) => p.id === id)!;

// ---------- the calendar ----------
export const XMAS = { plan: 225, stop: 330, end: 355 };
export const yearDay = (day: number) => ((day % 360) + 360) % 360;
const PEAK = 2.2, SLUMP = .75;
/** How good this Christmas is for one kind of toy. Nobody knows before December. */
const luck = (s: S, catId: string, day: number) => .75 + .6 * fixed(s.seed, Math.floor(day / 360), word(catId));
/** Busy and quiet months. guess = what a planner expects. */
export function seasonAt(s: S, catId: string, day: number, guess = false): number {
  const k = cat(catId), y = yearDay(day), m = Math.floor(y / 30);
  if (k.industry === "toys") return y >= XMAS.stop && y < XMAS.end ? (1 + (k.xmas ?? 0) * PEAK) * (guess ? 1 : luck(s, catId, day)) : y >= XMAS.end || y < 60 ? SLUMP : m === 10 ? 1 + (k.xmas ?? 0) * .5 : 1;
  return 1 + (m === 11 ? k.xmas ?? 0 : m === 10 ? (k.xmas ?? 0) * .5 : 0) + (m >= 5 && m <= 7 ? k.summer ?? 0 : 0);
}
/** Food sells unevenly: some weeks are busy, others are quiet. */
export const wave = (s: S, catId: string, day: number) => (cat(catId).industry === "food" ? .6 + .8 * fixed(s.seed, Math.floor(day / 7), word(catId)) : 1);
/** Pieces a day in an ordinary month, seen from the last two weeks. */
export function steady(s: S, p: Product): number { const l = p.days.slice(-14); return l.length ? l.reduce((a, d, i) => a + (d.u + d.lost) / seasonAt(s, p.cat, s.day - l.length + i, true), 0) / l.length : 0; }
/** Pieces a day we should expect now. */
export const expected = (s: S, p: Product) => steady(s, p) * seasonAt(s, p.cat, s.day, true);

// ---------- food ----------
const SHELF: Record<string, number> = { chips: 24, cereal: 30, cookies: 18, readymeal: 9, chocolate: 32, juice: 11, coffee: 36, icecream: 22 };
/** Days it keeps. A warehouse has a cold room. */
export const keeps = (s: S, p: Pick<Product, "cat">) => Math.round((SHELF[p.cat] ?? 30) * (1 + (parkLevel(s, "warehouse") + 1) * .25));
/** Days between two deliveries: our own kitchen bakes more often. */
export const gapOf = (s: S, p: Pick<Product, "made">) => (madeByFactory(s, p) ? 3 : 7);
export const covers = (s: S, p: Product) => { const l = typeOf(p) !== "food" ? [15, 30, 60] : gapOf(s, p) === 3 ? [4, 7, 10, 14, 21] : [7, 10, 14, 21, 30]; return l.includes(p.cover) ? l : [...l, p.cover].sort((a, b) => a - b); };
/** The operations chief looks a week ahead. */
const ahead = (s: S) => { const c = chief(s, "coo"); return c ? .35 + c.craft * .1 : 0; };
export function foodRate(s: S, p: Product): number {
  const k = ahead(s), r = expected(s, p); if (!k) return r; let past = 0, next = 0; for (let i = 1; i <= 14; i++) past += wave(s, p.cat, Math.max(0, s.day - i)) / 14; const g = gapOf(s, p); for (let i = 0; i < g; i++) next += wave(s, p.cat, s.day + i) / g;
  return r * (1 + k * (next / past - 1));
}
/** Keeps the boxes in line with the number in stock: whatever left, the oldest went first. */
export function sortBoxes(p: Product) {
  const l = (p.boxes ??= []); let d = p.stock - l.reduce((a, b) => a + b.n, 0);
  if (d > 1e-6) { if (l.at(-1)?.age === 0) l.at(-1)!.n += d; else l.push({ n: d, age: 0 }); }
  while (d < -1e-6 && l.length) { const n = Math.min(l[0].n, -d); l[0].n -= n; d += n; if (l[0].n < 1e-6) l.shift(); }
}
/** Pieces that go off within so many days if nobody buys them. */
export const goingOff = (s: S, p: Product, within: number) => { const L = keeps(s, p); return (p.boxes ?? []).reduce((a, b) => a + (b.age >= L - within ? b.n : 0), 0); };
/** 0 = straight from the oven, 1 = about to go off. */
const age = (s: S, p: Product) => { const l = p.boxes ?? [], n = l.reduce((a, b) => a + b.n, 0); return n > 0 ? l.reduce((a, b) => a + b.n * b.age, 0) / n / keeps(s, p) : .3; };
/** What would happen in the coming half year with this many days in stock. */
export function guess(s: S, p: Product, cover: number): { waste: number; empty: number } {
  const L = keeps(s, p), gap = gapOf(s, p), base = steady(s, p), cap = base > 0 ? unitsPerDay(s, p) / base : 9, k = ahead(s); let l: { n: number; age: number }[] = [], made = 0, gone = 0, want = 0, miss = 0; const w = (d: number) => wave(s, p.cat, Math.max(0, d));
  for (let i = -28; i < 180; i++) {
    const day = s.day + i; for (const b of l) b.age++; const bad = l.filter((b) => b.age >= L).reduce((a, b) => a + b.n, 0); l = l.filter((b) => b.age < L); if (i >= 0) gone += bad;
    if ((i + 28) % gap === 0) { let r = 0, next = 0; for (let j = 1; j <= 14; j++) r += w(day - j) / 14; for (let j = 0; j < gap; j++) next += w(day + j) / gap; r *= 1 + k * (next / r - 1); const n = Math.min(cap * gap, Math.max(0, r * cover - l.reduce((a, b) => a + b.n, 0))); if (n > 0) l.push({ n, age: 0 }); if (i >= 0) made += n; }
    let need = w(day); if (i >= 0) want += need; while (need > 1e-9 && l.length) { const n = Math.min(need, l[0].n); need -= n; l[0].n -= n; if (l[0].n < 1e-9) l.shift(); } if (i >= 0) miss += need;
  }
  return { waste: made ? Math.min(1, gone / made) : 0, empty: want ? miss / want : 0 };
}
const sum30 = (l?: number[]) => (l ?? []).reduce((a, x) => a + x, 0);
/** Part of the last month's goods that went off. */
export const wasted = (p: Product) => { const w = sum30(p.gone), u = p.days.slice(-30).reduce((a, d) => a + d.u, 0); return w + u > 0 ? w / (w + u) : 0; };
export const wasted30 = (p: Product) => sum30(p.gone);

// ---------- selling off ----------
/** An outlet pays this part of what the goods cost us. */
export const OUTLET = .6;
export const outletPays = (p: Product, n: number) => n * p.unitCost * OUTLET;
/** Goods we do not have to hand over to people who already paid. */
export const spare = (p: Product) => Math.max(0, p.stock - (p.owed ?? 0));
function clear(s: S, p: Product, n: number): number { const cost = n * p.unitCost, got = outletPays(p, n), bk = s.month.books; p.stock -= n; bk.stock -= cost; bk.waste = (bk.waste ?? 0) + cost - got; s.cash += got; p.profit -= cost - got; earn(s, p.id, 0, got - cost); if (p.boxes) sortBoxes(p); return got; }
export function sellOff(s: S, id: string, n: number): string | null {
  const p = of(s, id); n = Math.min(n, spare(p)); if (n < 1) return "Nothing to sell off"; const got = clear(s, p, n); say(s, "info", `An outlet takes ${Math.round(n).toLocaleString("en-US")} ${p.name} for $${Math.round(got).toLocaleString("en-US")}.`); return null;
}

// ---------- toys ----------
export const GIFTS = [{ name: "Careful", k: .7 }, { name: "Normal", k: 1 }, { name: "Big", k: 1.35 }];
/** Pieces people may want between 1 and 25 December, middle of the guess. */
export const xmasWant = (s: S, p: Product) => steady(s, p) * (1 + (cat(p.cat).xmas ?? 0) * PEAK) * (XMAS.end - XMAS.stop);
export const xmasOpen = (s: S) => { const y = yearDay(s.day); return y >= XMAS.plan && y < XMAS.stop; };
const thisYear = (s: S) => Math.floor(s.day / 360);
export const giftOf = (s: S, p: Product) => (p.gift?.year === thisYear(s) ? p.gift.k : null);
/** Pieces that can still be made before December, after what sells until then. */
export const xmasRoom = (s: S, p: Product) => Math.max(0, unitsPerDay(s, p) - expected(s, p)) * Math.max(0, XMAS.stop - yearDay(s.day)) * .9;
export function setGift(s: S, id: string, k: number): string | null { const p = of(s, id); if (!xmasOpen(s)) return "Too late for this Christmas"; p.gift = { year: thisYear(s), k }; return null; }
/** Extra goods for December, made as late as possible so the money is not tied up for long. */
const xmasGoal = (s: S, p: Product) => { const k = giftOf(s, p); return k === null || !xmasOpen(s) ? 0 : xmasWant(s, p) * k - xmasRoom(s, p); };
/** Chilled goods take a little more room. */
export const roomFor = (p: Pick<Product, "cat">) => (typeOf(p) === "food" ? 1.2 : 1);
/** Goods made ahead for Christmas already wait at the stores, so they take no room in ours. */
export const atStores = (s: S, p: Product) => { const y = yearDay(s.day); return typeOf(p) === "toys" && y >= XMAS.plan && y < XMAS.end && giftOf(s, p) !== null ? Math.max(0, p.stock - steady(s, p) * p.cover) : 0; };
/** Stores take no new toys in December. */
export const closedNow = (s: S, p: Product) => { const y = yearDay(s.day); return typeOf(p) === "toys" && p.launched !== null && y >= XMAS.stop && y < XMAS.end; };

// ---------- fashion ----------
export const COLLECTION = 90;
export const collNow = (day: number) => Math.floor(day / COLLECTION);
/** The next collection can be chosen two weeks before its season starts. */
export const collNext = (day: number) => Math.floor((day + 15) / COLLECTION);
export const collName = (n: number) => ["Spring", "Summer", "Autumn", "Winter"][((n % 4) + 4) % 4];
/** The look everybody wants in a season. Never the same twice in a row. */
export function trendOf(s: S, n: number): string { let i = Math.floor(fixed(s.seed, 901) * STYLES.length); for (let k = 1; k <= n; k++) i = (i + 1 + Math.floor(fixed(s.seed, 901 + k) * (STYLES.length - 1))) % STYLES.length; return STYLES[i].id; }
const TREND = [.25, .45, .25, .08, .06, .3, .08, 0];
export const inFashion = (s: S, p: Product) => typeOf(p) === "fashion" && p.style === trendOf(s, collNow(s.day)) && !stale(s, p);
export const stale = (s: S, p: Product) => (p.coll ?? collNow(s.day)) < collNow(s.day);
/** Products that still wait for the coming collection. */
export const waiting = (s: S) => s.products.filter((p) => p.active && p.launched !== null && typeOf(p) === "fashion" && (p.coll ?? collNow(s.day)) < collNext(s.day));
export type Choice = "basic" | "trend";
/** What new designs cost: a share of what the product sold in the last three months, up to a limit. So a small label can keep up. */
export const collCost = (s: S, p: Product, k: Choice) => { const full = redesignCost(s) * (k === "trend" ? .6 : .35), sold = p.days.slice(-30).reduce((a, d) => a + d.u, 0) * 3 * p.price; return Math.round(Math.min(full, Math.max(1500, sold * (k === "trend" ? .06 : .035))) / 100) * 100; };
export function newCollection(s: S, picks: Record<string, Choice>): string | null {
  const l = Object.entries(picks), cost = l.reduce((a, [id, k]) => a + collCost(s, of(s, id), k), 0); if (!l.length) return "Choose something first"; if (s.cash < cost) return "Not enough cash"; const n = collNext(s.day);
  s.cash -= cost; s.month.books.research += cost;
  for (const [id, k] of l) { const p = of(s, id); clear(s, p, spare(p)); p.coll = n; p.bold = k === "trend"; p.fresh = k === "trend" ? 1 : Math.max(p.fresh, .92); if (k === "trend") p.style = trendOf(s, n); p.version++; }
  say(s, "good", `The ${collName(n).toLowerCase()} collection is in the stores.`); return null;
}

// ---------- skincare ----------
/** Part of all buyers who never look at anything but the cream a rival sells them. */
const TAKEN = .2;
const MOST = .42;
export const regs = (p: Product, c: CityId, g: number) => p.regs?.[c]?.[g] ?? 0;
export const away = (b: Brand, c: CityId, g: number) => b.away?.[c]?.[g] ?? 0;
/** Splits the buyers of one group: our regulars by product, and the part that is still open to choose. */
export function split(s: S, mine: Product[], c: CityId, g: number): { reg: number[]; open: number[] } | null {
  if (!mine.length || typeOf(mine[0]) !== "beauty") return null; const r = mine.map((p) => regs(p, c, g)), all = r.reduce((a, x) => a + x, 0), k = all > .8 ? .8 / all : 1;
  return { reg: r.map((x) => x * k), open: mine.map((p) => Math.max(0, 1 - TAKEN - all * k) * (1 - away(s.brands.find((b) => b.id === p.brandId)!, c, g))) };
}
/** Regulars only buy where they find it, but they look harder. */
export const finds = (reach: number) => Math.min(1, reach * 2);
export const satisfied = (q: number) => clamp((q - 39) / 26, -1, 1);
/** After a day of sales: the pleased come back, the disappointed stay away from the whole brand. won = part of each group that tried it. */
export function regularsDay(s: S, p: Product, c: CityId, won: number[], got: number) {
  const t = satisfied(p.quality), b = s.brands.find((x) => x.id === p.brandId)!; const r = ((p.regs ??= {})[c] ??= SEGS.map(() => 0)), a = ((b.away ??= {})[c] ??= SEGS.map(() => 0));
  for (let g = 0; g < SEGS.length; g++) { r[g] = clamp(r[g] + .009 * Math.max(0, t) * won[g] * got * (1 - r[g] / MOST) - r[g] * (.0035 + .012 * (1 - got) + .02 * Math.max(0, -t)), 0, MOST); a[g] = clamp(a[g] + .014 * Math.max(0, -t) * won[g] * got * (1 - a[g]), 0, .7); }
}
const people = (s: S, f: (c: CityId, g: number) => number, aff?: number[]) => s.cities.reduce((a, c) => a + SEGS.reduce((x, _, g) => x + f(c, g) * cityGroup(c, g) * Math.min(1, aff?.[g] ?? 1), 0), 0);
export const regulars = (s: S, p: Product) => people(s, (c, g) => regs(p, c, g), cat(p.cat).aff);
export const awayFrom = (s: S, b: Brand) => people(s, (c, g) => away(b, c, g));
/** Part of the regulars who leave when the price goes up. */
export const priceShock = (from: number, to: number) => clamp((to / from - 1) * 2, 0, .8);
/** Part of the regulars who do not like the new recipe. */
export const recipeShock = (a: Pick<Product, "design" | "style" | "extras" | "model">, b: Pick<Product, "design" | "style" | "extras" | "model">) => clamp(a.design.reduce((x, d, i) => x + Math.abs(d - b.design[i]), 0) * .7 + (a.style !== b.style ? .1 : 0) + (a.extras.join() !== b.extras.join() ? .08 : 0) + ((a.model ?? 0) !== (b.model ?? 0) ? .3 : 0), 0, .8);
export function loseRegulars(p: Product, part: number) { if (p.regs && part > 0) for (const c of Object.keys(p.regs) as CityId[]) p.regs[c] = p.regs[c]!.map((x) => x * (1 - part)); }

// ---------- electronics ----------
export const WARRANTY = [
  { name: "6 months", k: .5, fit: [-.05, 0, -.12, -.25, -.3, -.08, -.12, -.3] },
  { name: "1 year", k: 1, fit: [0, 0, 0, 0, 0, 0, 0, 0] },
  { name: "3 years", k: 2.3, fit: [.04, 0, .1, .2, .26, .06, .12, .28] },
];
/** Part of the pieces that break within a year. Better work and a reliable design break less. */
export const faults = (p: Pick<Product, "quality" | "design">) => clamp((.2 - p.quality * .0021) * (1.25 - .9 * p.design[3]), .008, .2);
export const REPAIR = .6;
/** What one sold piece costs in repairs later on. */
export const repairEach = (p: Product, w = p.warranty ?? 1) => faults(p) * WARRANTY[w].k * p.unitCost * REPAIR;
export const repairs30 = (p: Product) => sum30(p.fixed);
export function setWarranty(s: S, id: string, w: number): string | null { of(s, id).warranty = w; return null; }

// ---------- all together ----------
/** What each rule adds to how much a group wants it. */
export function goodsFit(s: S, p: Product): number[] | null {
  switch (typeOf(p)) {
    case "food": { const x = .4 * (.3 - age(s, p)); return SEGS.map((g) => x * g.quality); }
    case "fashion": return inFashion(s, p) ? TREND : null;
    case "tech": return WARRANTY[p.warranty ?? 1].fit;
    default: return null;
  }
}
/** Freshness lost each day. A good cream stays a good cream; clothes age by the season instead. */
export const ageing = (p: Product) => ({ beauty: .0004, toys: .0006, food: .0006, fashion: .0003, tech: .0011 })[typeOf(p)];
/** Sets up what a product needs. Old saves get it on their first day. */
export function outfit(s: S, p: Product) { const t = typeOf(p); if (t === "food" && !p.boxes) { p.boxes = []; if (p.cover === 30) p.cover = 10; sortBoxes(p); } if (t === "fashion") p.coll ??= collNext(s.day); }
/** Pieces the makers aim for. */
export function goalOf(s: S, p: Product): number {
  const t = typeOf(p), first = p.days.length < 21;
  if (t === "food") return Math.max(foodRate(s, p) * p.cover, (first ? [2_000, 4_000, 7_000, 7_000, 7_000][s.stage] : 250) / usual(p));
  return Math.max(expected(s, p) * p.cover, [8_000, 16_000, 24_000, 24_000, 24_000][s.stage] / usual(p), t === "toys" ? xmasGoal(s, p) : 0);
}
const n0 = (n: number) => Math.round(n).toLocaleString("en-US");
/** The morning of a day, before anything is made or sold. */
export function morning(s: S) {
  const bk = s.month.books, y = yearDay(s.day);
  for (const p of s.products) {
    if (!p.active) continue; outfit(s, p); const t = typeOf(p);
    if (t === "food") {
      sortBoxes(p); const L = keeps(s, p); let bad = 0; for (const b of p.boxes!) if (++b.age >= L) bad += b.n;
      if (bad > 0) { const cost = bad * p.unitCost; p.boxes = p.boxes!.filter((b) => b.age < L); p.stock = Math.max(0, p.stock - bad); bk.stock -= cost; bk.waste = (bk.waste ?? 0) + cost; p.profit -= cost; earn(s, p.id, 0, -cost); if (!p.gone?.some((x) => x > 0) && bad >= 1) say(s, "bad", `${n0(bad)} ${p.name} went off and are thrown away.`); }
      (p.gone ??= []).push(bad); if (p.gone.length > 30) p.gone.shift(); p.next = Math.max(0, (p.next ?? 0) - 1);
    }
    if (t === "fashion" && s.day % COLLECTION === 0 && stale(s, p)) p.fresh = Math.max(.3, p.fresh - (p.bold ? .32 : .2));
    if (t === "tech") { const due = p.due ?? 0, back = due / 120, cost = back * p.unitCost * REPAIR; p.due = due - back; s.cash -= cost; bk.repairs = (bk.repairs ?? 0) + cost; p.profit -= cost; if (cost > 0) earn(s, p.id, 0, -cost); (p.fixed ??= []).push(cost); if (p.fixed.length > 30) p.fixed.shift(); }
    if (t === "toys" && p.launched !== null) {
      if (y === XMAS.stop) say(s, "info", `Stores take no new toys now. ${n0(p.stock)} ${p.name} are ready for Christmas.`);
      if (y === XMAS.end) { const d = p.days.slice(-(XMAS.end - XMAS.stop)), sold = d.reduce((a, x) => a + x.u, 0), lost = d.reduce((a, x) => a + x.lost, 0), left = Math.min(spare(p), p.stock - steady(s, p) * SLUMP * p.cover); p.xmas = { sold: Math.round(sold), lost: Math.round(lost), left: 0 };
        // Christmas packs are worth little on the 26th.
        if (left > sold * .03 && left >= 1) { p.xmas.left = Math.round(left); const got = clear(s, p, left); say(s, "info", `Christmas is over. ${n0(left)} ${p.name} in Christmas packs go to an outlet for $${n0(got)}.`); }
        else if (lost > sold * .1) say(s, "bad", `Christmas is over. ${n0(lost)} people wanted ${p.name} and found empty shelves.`); else say(s, "good", `Christmas is over. ${n0(sold)} ${p.name} sold, hardly any left.`); }
    }
  }
  for (const b of s.brands) if (b.away) for (const c of Object.keys(b.away) as CityId[]) b.away[c] = b.away[c]!.map((x) => x * (1 - .002));
}
/** After the shops close. */
export function sold(s: S, p: Product, n: number) { if (typeOf(p) === "tech" && n > 0) p.due = (p.due ?? 0) + n * faults(p) * WARRANTY[p.warranty ?? 1].k; if (p.boxes) sortBoxes(p); }
