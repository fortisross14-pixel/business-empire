// Every type of goods has one rule of its own.
import { describe, expect, it } from "vitest";
import * as A from "../src/game/sim/actions";
import { advice } from "../src/game/sim/advice";
import { CASES, caseDay, caseOf, caseOpen } from "../src/game/sim/cases";
import { INDUSTRIES, cat, type IndustryId } from "../src/game/sim/data";
import * as X from "../src/game/sim/goods";
import { shares } from "../src/game/sim/market";
import { stockGoal, storageUsed } from "../src/game/sim/rules";
import { newGame, profitOf, type Product, type S } from "../src/game/sim/state";
import { tick } from "../src/game/sim/tick";
import { make, type Way } from "./players";
import { meet } from "./bot";

const CATS: Record<IndustryId, string> = { food: "cookies", toys: "plush", fashion: "tshirt", beauty: "moisturizer", tech: "earbuds" };
/** A company with one product that people know and find. */
const shop = (ind: IndustryId, day = 0, id = CATS[ind]): [S, Product] => {
  const s = newGame("T", "#2f6fd0", ind, "normal", 9); s.day = day; s.cash = 2e6; A.createBrand(s, { name: "B", color: "#e2557b", mark: "circle", position: "everyday" });
  expect(make(s, { industry: ind, cats: [], targets: [3], position: "everyday", ratio: 1 } as Way, id)).toBeNull(); const p = s.products[0]; p.dev = 1; for (const c of ["bazaar", "valuemart"]) A.toggleListing(s, c, p.id, "aurelia"); p.know.aurelia.fill(.4); return [s, p];
};
const run = (s: S, days: number, each?: (s: S) => void) => { for (let i = 0; i < days; i++) { s.cash = Math.max(s.cash, 5e5); tick(s); s.event = null; s.board = null; meet(s); each?.(s); } };

describe("food goes off", () => {
  it("the boxes always add up to the stock, and nothing gets older than it keeps", () => { const [s, p] = shop("food"); A.setCover(s, p.id, 21); run(s, 120, () => { expect(p.boxes!.reduce((a, b) => a + b.n, 0)).toBeCloseTo(p.stock, 3); expect(Math.max(0, ...p.boxes!.map((b) => b.age))).toBeLessThan(X.keeps(s, p)); }); });
  it("much stock is thrown away, little stock leaves empty shelves, and the forecast says so", () => {
    const out = [7, 10, 30].map((c) => { const [s, p] = shop("food"); s.knowhow.cookies = 0; let gone = 0, lost = 0, all = 0; run(s, 60); A.setCover(s, p.id, c); run(s, 240, () => { gone += p.gone!.at(-1)!; lost += p.days.at(-1)!.lost; all += p.days.at(-1)!.u + p.days.at(-1)!.lost; }); return { waste: gone / all, empty: lost / all, g: X.guess(s, p, c) }; });
    expect(out[0].empty).toBeGreaterThan(out[1].empty); expect(out[2].waste).toBeGreaterThan(.1); expect(out[1].waste).toBeLessThan(.03); for (const o of out) { expect(Math.abs(o.waste - o.g.waste)).toBeLessThan(.15); expect(Math.abs(o.empty - o.g.empty)).toBeLessThan(.12); }
  });
  it("our own kitchen delivers more often, and a warehouse keeps food longer", () => { const [s, p] = shop("food"); expect(X.gapOf(s, p)).toBe(7); const L = X.keeps(s, p); s.buildings.push({ id: "w", plot: 5, kind: "warehouse", level: 0, name: "W", ready: 0, director: null, lines: [], made: 0 }); expect(X.keeps(s, p)).toBeGreaterThan(L); s.buildings.push({ id: "f", plot: 1, kind: "factory", level: 0, name: "F", ready: 0, director: null, lines: [{ id: "l", job: null }], made: 0 }); expect(A.setMaker(s, p.id, { kind: "factory", line: "l" })).toBeNull(); expect(X.gapOf(s, p)).toBe(3); });
  it("selling off costs money, so it is no way to win a case", () => { const [s, p] = shop("food"); run(s, 30); p.stock = 1000; const b = { ...s.month.books }, c = s.cash; expect(X.sellOff(s, p.id, 500)).toBeNull(); expect(s.cash - c).toBeCloseTo(500 * p.unitCost * X.OUTLET, 3); expect(s.month.books.sales).toBe(b.sales); expect(profitOf(s.month.books)).toBeLessThan(profitOf(b)); });
});

describe("room in the storage", () => {
  it("a product whose maker is too small does not keep the others out", () => { const [s, p] = shop("food"); s.stage = 4; expect(make(s, { industry: "beauty", cats: [], targets: [3], position: "everyday", ratio: .6 } as Way, "moisturizer")).toBeNull(); const q = s.products[1]; q.dev = 1; q.cover = 60; for (const c of ["bazaar", "valuemart"]) A.toggleListing(s, c, q.id, "aurelia"); for (const x of [p, q]) x.know.aurelia.fill(.9); run(s, 60); let sold = 0, lost = 0; run(s, 90, () => { sold += p.days.at(-1)!.u; lost += p.days.at(-1)!.lost; }); expect(q.short).toBe("maker"); expect(lost / (sold + lost)).toBeLessThan(.15); });
});

describe("toys live on Christmas", () => {
  const xmas = (k: number) => { const [s, p] = shop("toys", 150); let top = 0; run(s, 205, () => { if (k && X.xmasOpen(s) && X.giftOf(s, p) === null) X.setGift(s, p.id, k); top = Math.max(top, storageUsed(s)); }); return { p, s, top }; };
  it("a plan fills the shelves, and without one they are empty before Christmas", () => { const none = xmas(0).p.xmas ?? null, a = xmas(0), b = xmas(1.35); run(a.s, 2); run(b.s, 2); void none; expect(a.p.xmas!.lost).toBeGreaterThan(a.p.xmas!.sold * .2); expect(b.p.xmas!.sold).toBeGreaterThan(a.p.xmas!.sold * 1.3); });
  it("stores take nothing new in December, and the leftovers go cheap on the 26th", () => { const [s, p] = shop("toys", 200); run(s, 128); p.stock = 60_000; run(s, 4); const n = p.stock; run(s, 1); expect(p.stock).toBeLessThanOrEqual(n); while (X.yearDay(s.day) < X.XMAS.end) run(s, 1); expect(p.xmas!.left).toBeGreaterThan(1000); expect(s.month.books.waste!).toBeGreaterThan(0); });
  it("asks for a plan in time, and not when it is too late", () => { const [s, p] = shop("toys", 180); run(s, 60); expect(advice(s).some((t) => t.id === "xmas" + p.id)).toBe(true); const before = stockGoal(s, p); X.setGift(s, p.id, 1); expect(advice(s).some((t) => t.id === "xmas" + p.id)).toBe(false); run(s, 88); expect(stockGoal(s, p)).toBeGreaterThan(before); run(s, 5); expect(X.setGift(s, p.id, 1)).toMatch(/late/); });
});

describe("fashion wants something new", () => {
  it("old clothes sell worse every season, a new collection brings people back", () => { const [s, p] = shop("fashion"); run(s, 80); const f0 = p.fresh; run(s, 200); expect(X.stale(s, p)).toBe(true); expect(p.fresh).toBeLessThan(f0 - .3); const had = p.days.slice(-10).reduce((a, d) => a + d.u + d.lost, 0); expect(X.newCollection(s, { [p.id]: "trend" })).toBeNull(); expect(p.style).toBe(X.trendOf(s, X.collNext(s.day))); expect(p.stock).toBe(0); run(s, 30); expect(p.days.slice(-10).reduce((a, d) => a + d.u + d.lost, 0)).toBeGreaterThan(had * 1.2); });
  it("the look in fashion changes every season", () => { const [s] = shop("fashion"); for (let n = 1; n < 30; n++) expect(X.trendOf(s, n)).not.toBe(X.trendOf(s, n - 1)); });
  it("basics keep their look and age slowly, the look of the season ages fast", () => { const left = (["basic", "trend"] as const).map((k) => { const [s, p] = shop("fashion"); run(s, 80); X.newCollection(s, { [p.id]: k }); run(s, 105); return p.fresh; }); expect(left[0]).toBeGreaterThan(left[1]); });
});

describe("skincare lives on regulars", () => {
  const good = (q: number, days = 200) => { const [s, p] = shop("beauty"); run(s, days, () => { p.quality = q; }); return [s, p] as const; };
  it("a good cream wins regulars, a bad one drives people away from the whole brand", () => { const [s, p] = good(70), [t, q] = good(15); expect(X.regulars(s, p)).toBeGreaterThan(2_000); expect(p.loyal!).toBeGreaterThan(.1); expect(X.awayFrom(s, s.brands[0])).toBeLessThan(1); expect(X.regulars(t, q)).toBeLessThan(100); expect(X.awayFrom(t, t.brands[0])).toBeGreaterThan(1_000); });
  it("a higher price and another recipe cost regulars, a lower price does not", () => { const [s, p] = good(70), n = X.regulars(s, p); A.setPrice(s, p.id, p.price * .9); expect(X.regulars(s, p)).toBeCloseTo(n, 6); A.setPrice(s, p.id, p.price * 1.2); const m = X.regulars(s, p); expect(m).toBeLessThan(n * .7); A.redesign(s, p.id, { design: [.7, .1, .1, .1], material: 1, targets: [3], style: "elegant", extras: [] }); expect(X.regulars(s, p)).toBeLessThan(m * .8); });
  it("all shares of a market still add up to one", () => { const [s, p] = good(70); void p; for (const c of ["moisturizer"]) expect(shares(s, c, "aurelia").reduce((a, x) => a + x.share, 0)).toBeCloseTo(1, 6); });
});

describe("electronics come back", () => {
  it("poor work costs far more in repairs, and a long warranty more still", () => { const paid = (q: number, w: number) => { const [s, p] = shop("tech"); X.setWarranty(s, p.id, w); let c = 0, n = 0; run(s, 300, () => { p.quality = q; c += p.fixed!.at(-1)!; n += p.days.at(-1)?.u ?? 0; }); return c / n; }; const bad = paid(25, 1), fine = paid(75, 1); expect(bad).toBeGreaterThan(fine * 2); expect(paid(25, 2)).toBeGreaterThan(bad * 1.5); expect(paid(25, 0)).toBeLessThan(bad); });
  it("a long warranty wins careful buyers", () => { const [s, p] = shop("tech"); X.setWarranty(s, p.id, 2); const f = X.goodsFit(s, p)!; expect(f[7]).toBeGreaterThan(.2); expect(f[1]).toBe(0); });
});

describe("old games and cases", () => {
  it("a save from before the rules carries on", () => { for (const i of INDUSTRIES) { const [s, p] = shop(i.id); run(s, 40); for (const k of ["boxes", "next", "gone", "coll", "bold", "regs", "loyal", "warranty", "due", "fixed", "short"] as const) delete p[k]; delete s.month.books.waste; delete s.month.books.repairs; delete s.brands[0].away; for (const m of s.months) { delete m.books.waste; delete m.books.repairs; } p.cover = 30; run(s, 40); expect(Number.isFinite(s.cash)).toBe(true); expect(Number.isFinite(profitOf(s.month.books))).toBe(true); expect(Number.isFinite(profitOf(s.months.at(-1)!.books))).toBe(true); expect(p.sold).toBeGreaterThan(0); if (i.id === "food") expect(p.cover).toBeLessThan(20); if (i.id === "fashion") expect(X.stale(s, p)).toBe(false); expect(cat(p.cat).industry).toBe(i.id); } });
  it("the Christmas case starts in September and does not hold back the others", () => { const c = caseOf("xmas")!, s = c.make(); expect(s.day).toBe(240); expect(caseDay(s)).toBe(0); expect(c.now(s)).toBe(0); expect(s.months.map((m) => m.m)).toEqual([6, 7]); const done = { first: 1, unknown: 1, workshop: 1, debt: 1 }; expect(caseOpen(done, CASES.findIndex((x) => x.id === "north"))).toBe(true); });
});
