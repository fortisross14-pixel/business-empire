import { describe, expect, test } from "vitest";
import * as A from "../src/game/sim/actions";
import { advice } from "../src/game/sim/advice";
import { CASES, OPENS, caseOpen } from "../src/game/sim/cases";
import { CATEGORIES, EXTRAS, FORMATS, INDUSTRIES, PLAIN, STYLES, shapeFit, usualPrice } from "../src/game/sim/data";
import { dayDemand, funnel } from "../src/game/sim/market";
import { devCost, devDays, productLimit, qualityOf } from "../src/game/sim/rules";
import { newGame, profitOf, type S } from "../src/game/sim/state";
import { tick } from "../src/game/sim/tick";
import { SOLVE, grow, make, play, start, type Way } from "./players";

const COOKIES: Way = { industry: "food", cats: ["cookies", "coffee", "chocolate"], targets: [0, 1], position: "everyday", ratio: 1 };
const fresh = (mode: "founder" | "angel" | "free", who = "") => { const s = newGame("T", "#000", "beauty", "normal", 3, mode, who); A.createBrand(s, { name: "B", color: "#e2557b", mark: "circle", position: "everyday" }); return s; };
const draft = (s: S, o: object = {}) => ({ ...PLAIN, brandId: s.brands[0].id, cat: "cleanser", name: "X", design: [.3, .3, .2, .2], material: 1, price: 14, targets: [0], made: { kind: "supplier" as const, id: "makewell" }, ...o });

describe("business cases", () => {
  for (const c of CASES) test(`${c.id}: a sensible player solves it, doing nothing does not`, () => {
    const s = c.make(); expect(s.day).toBe(0); SOLVE[c.id].open(s); play(s, c.days + 5, SOLVE[c.id].day); expect(s.won).toBeGreaterThan(0);
    const idle = c.make(); play(idle, c.days + 5, (x) => { x.event = null; }); expect(idle.won).toBe(0); expect(idle.lost || idle.over).toBe(true);
  });
  test("the first two are open, and enough can be opened to reach both long games", () => { const done: Record<string, number> = {}; expect(CASES.map((_, i) => caseOpen(done, i))).toEqual([true, true, false, false, false, false]); for (const c of CASES) { expect(caseOpen(done, CASES.indexOf(c))).toBe(true); done[c.id] = 1; } expect(Math.max(...Object.values(OPENS))).toBeLessThanOrEqual(CASES.length); });
  test("the same case is always the same", () => { for (const c of CASES) expect(JSON.stringify(c.make())).toBe(JSON.stringify(c.make())); });
});

describe("entrepreneur", () => {
  test("starts small: one simple product, no factory, no big stores, a small loan", () => {
    const s = fresh("founder", "saver"); expect(A.build(s, 1, "factory", 0)).toMatch(/Small company/); expect(A.createProduct(s, draft(s, { cat: "serum" }))).toMatch(/Start-up/); expect(A.createProduct(s, draft(s))).toBeNull(); expect(productLimit(s)).toBe(1); expect(A.createProduct(s, draft(s))).toMatch(/too small/);
    expect(A.chainSays(s, "valuemart", s.products[0].id)).toMatch(/Start-up/); expect(A.chainSays(s, "bazaar", s.products[0].id)).toBeNull(); expect(A.borrow(s, 30_000)).toBeNull(); expect(A.borrow(s, 300_000)).toMatch(/not lend/);
  });
  test("grows through the stages with one good idea", () => { const s = play(start("founder", COOKIES), 420, (x) => grow(x, COOKIES)); expect(s.over).toBe(false); expect(s.stage).toBeGreaterThanOrEqual(2); });
  test("the wrong idea stays at the kitchen table for long", () => { const w: Way = { industry: "tech", cats: ["earbuds"], targets: [7], position: "young", ratio: 1.5 }; const s = play(start("founder", w), 200, (x) => grow(x, w)); expect(s.stage).toBe(0); });
  test("the adviser never sends a founder to something that is closed", () => { const s = fresh("founder"); expect(advice(s)[0].id).toBe("product"); A.createProduct(s, draft(s)); expect(advice(s)[0].id).toMatch(/^sell/); });
});

describe("business angel", () => {
  test("factory, two products and store chains from the first day", () => { const s = fresh("angel", "engineer"); const line = s.buildings[1].lines[0].id; expect(s.buildings[1].director).toBeTruthy(); expect(A.createProduct(s, draft(s, { made: { kind: "factory", line } }))).toBeNull(); expect(A.createProduct(s, draft(s, { cat: "serum", name: "Y" }))).toBeNull(); expect(A.chainSays(s, "valuemart", s.products[0].id)).toBeNull(); });
  test("the merchant's friends charge no listing fee", () => { const s = fresh("angel", "merchant"); make(s, { ...COOKIES, targets: [0] }, "cleanser"); const c = s.cash; expect(A.toggleListing(s, "valuemart", s.products[0].id, "aurelia")).toBeNull(); expect(s.cash).toBe(c); });
  test("a kept promise brings a cheque, a broken one costs shares", () => {
    const a = fresh("angel", "banker"); a.month.books.sales = 160_000; const c = a.cash; tick(a); expect(a.event?.title).toBe("Promise kept"); expect(a.cash).toBeGreaterThan(c + 400_000); expect(a.angel!.round).toBe(1);
    const b = fresh("angel", "banker"); for (let i = 0; i < 360; i++) tick(b); expect(b.event?.title).toMatch(/disappointed/); expect(b.sold).toBeCloseTo(.43);
  });
});

describe("designing products", () => {
  test("forty kinds, eight in every industry, with something simple to start with", () => { expect(CATEGORIES.length).toBe(40); for (const i of INDUSTRIES) { const l = CATEGORIES.filter((c) => c.industry === i.id); expect(l.length).toBe(8); expect(l.filter((c) => !c.tier).length).toBeGreaterThanOrEqual(3); } });
  test("no size, look or special is best for everybody", () => { for (const f of [...FORMATS.filter((_, i) => i !== 1), ...STYLES.filter((x) => x.id !== "clean")]) expect(Math.min(...f.fit)).toBeLessThan(0); for (const l of Object.values(EXTRAS)) for (let g = 0; g < 8; g++) expect(Math.max(...l.map((x) => x.fit[g]))).toBeGreaterThanOrEqual(.1); });
  test("development takes time and money, and care shows in quality", () => { const s = fresh("free"); expect(devDays(s, "perfume", 1, 0)).toBeGreaterThan(devDays(s, "shampoo", 1, 0)); expect(devCost(s, "shampoo", 2, 2)).toBeGreaterThan(devCost(s, "shampoo", 0, 0)); const q = [0, 1, 2].map((effort) => qualityOf(s, { ...draft(s), effort })); expect(q[0]).toBeLessThan(q[1]); expect(q[1]).toBeLessThan(q[2]); A.createProduct(s, draft(s)); const p = s.products[0], n = p.dev; for (let i = 0; i < n - 1; i++) tick(s); expect(p.launched).toBeNull(); tick(s); tick(s); expect(p.launched).not.toBeNull(); });
  test("specials need know-how", () => { const s = fresh("free"); expect(A.createProduct(s, draft(s, { extras: ["tested"] }))).toMatch(/15 know-how/); s.knowhow.cleanser = 20; expect(A.createProduct(s, draft(s, { extras: ["tested", "vegan", "refill"] }))).toMatch(/Up to 2/); expect(A.createProduct(s, draft(s, { extras: ["tested", "vegan"] }))).toBeNull(); });
  test("a look moves the groups it is made for", () => { const s = fresh("free"); A.createProduct(s, draft(s)); const p = s.products[0]; const w = (g: number) => funnel(s, p, "aurelia", g).want; const a = [w(5), w(6)]; p.style = "elegant"; expect(w(5)).toBeGreaterThan(a[0]); expect(w(6)).toBeLessThan(a[1]); expect(shapeFit(p)[5]).toBeGreaterThan(0); });
  test("a small size sells more packs for about the same money", () => { const units = (format: number) => { const s = fresh("free"); A.createProduct(s, draft(s, { format, price: usualPrice("cleanser", format), targets: [] })); const p = s.products[0]; p.dev = 0; p.launched = 0; p.quality = 42; A.toggleListing(s, "valuemart", p.id, "aurelia"); for (const g of p.know.aurelia.keys()) p.know.aurelia[g] = .5; return dayDemand(s).reduce((x, d) => x + d.units, 0); }; expect(units(0)).toBeGreaterThan(units(1) * 1.3); expect(units(0) * .6).toBeLessThan(units(1) * 1.4); });
});
test("every dollar is on the books in both long games", () => { for (const m of ["founder", "angel"] as const) { const s = play(start(m, { ...COOKIES, loan: 30_000 }), 390, (x) => grow(x, COOKIES)); let cash = s.months[0].cash; for (const x of s.months.slice(1)) { const e = cash + profitOf(x.books) - x.books.invested + x.books.borrowed - x.books.stock; expect(Math.abs(e - x.cash)).toBeLessThan(1); cash = x.cash; } } });
