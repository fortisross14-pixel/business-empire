import { describe, expect, test } from "vitest";
import * as A from "../src/game/sim/actions";
import { advice } from "../src/game/sim/advice";
import { CATEGORIES, FACTORY, SEGS } from "../src/game/sim/data";
import { funnel, wantScore } from "../src/game/sim/market";
import { companyValue, forecast, qualityOf } from "../src/game/sim/rules";
import { newGame, profitOf, type S } from "../src/game/sim/state";
import { tick } from "../src/game/sim/tick";
import { add, meet, open, run, type Plan } from "./bot";

const PLAN: Plan = { industry: "beauty", cats: ["cleanser"], targets: [1, 2], position: "premium", material: 2, ratio: 1.1 };
const pass = (s: S, n: number) => { for (let i = 0; i < n; i++) { s.event = null; tick(s); meet(s); } };

describe("better factories and directors make better products", () => {
  const quality = (level: number, craft: number, material: number) => { const s = newGame("T", "#000", "beauty", "easy", 3); s.cash = 5e7; A.build(s, 1, "factory", level); const d = s.candidates.find((c) => c.role === "factory")!; d.craft = craft; d.trait = ""; A.hire(s, d.id, s.buildings[1].id); return qualityOf(s, { made: { kind: "factory", line: s.buildings[1].lines[0].id }, material, cat: "serum" }); };
  test("investment", () => { const q = FACTORY.map((_, i) => quality(i, 3, 1)); expect(q).toEqual([...q].sort((a, b) => a - b)); expect(q[3] - q[0]).toBeGreaterThan(20); });
  test("director", () => expect(quality(1, 5, 1) - quality(1, 1, 1)).toBeGreaterThan(10));
  test("materials", () => expect(quality(1, 3, 3)).toBeGreaterThan(quality(1, 3, 0)));
});

describe("the four questions behind every sale", () => {
  test("nobody knows, nobody finds: nobody buys", () => { const s = open(PLAN); pass(s, 60); const p = s.products[0]; expect(p.launched === null || p.sold < 1).toBe(true); expect(funnel(s, p, "aurelia", 1).find).toBe(0); });
  test("a store chain makes it findable and a campaign makes it known", () => { const s = open(PLAN); A.toggleListing(s, "valuemart", s.products[0].id, "aurelia"); expect(funnel(s, s.products[0], "aurelia", 3).find).toBeGreaterThan(.3); A.startCampaign(s, { city: "aurelia", brandId: s.brands[0].id, productId: s.products[0].id, groups: [1, 2], medium: "social", message: 0, perDay: 2000, days: 60 }); pass(s, 50); expect(funnel(s, s.products[0], "aurelia", 1).know).toBeGreaterThan(.2); expect(s.products[0].sold).toBeGreaterThan(100); });
  test("targeting a group makes it want the product more, and others less", () => { const o = { design: [.4, .2, .3, .1], quality: 55, rep: 40, position: "premium", fresh: 1 }; expect(wantScore({ ...o, targets: [2] }, "beauty", 2)).toBeGreaterThan(wantScore({ ...o, targets: [] }, "beauty", 2)); expect(wantScore({ ...o, targets: [2] }, "beauty", 7)).toBeLessThan(wantScore({ ...o, targets: [] }, "beauty", 7)); });
  test("a dearer product is liked less", () => { const s = open(PLAN); const p = s.products[0]; const a = funnel(s, p, "aurelia", 0).price; A.setPrice(s, p.id, p.price * 1.6); expect(funnel(s, p, "aurelia", 0).price).toBeLessThan(a); });
  test("media aim: social media reaches chosen students better than magazines", () => { const s = open(PLAN); const o = { groups: [0], message: 0, city: "aurelia" as const, brandId: s.brands[0].id, productId: s.products[0].id, perDay: 1500 }; expect(forecast(s, { ...o, medium: "social" }, 60).people).toBeGreaterThan(forecast(s, { ...o, medium: "press" }, 60).people * 2); });
});

describe("money", () => {
  test("every dollar is on the books", () => {
    const s = run({ ...PLAN, cats: ["serum", "moisturizer", "cleanser"], grow: true }, 420); let cash = s.months[0].cash;
    // Investments and goods in storage take cash without being a cost; loans and rewards bring cash without being profit.
    for (const m of s.months.slice(1)) { const expected = cash + profitOf(m.books) - m.books.invested + m.books.borrowed - m.books.stock; expect(Math.abs(expected - m.cash)).toBeLessThan(1); cash = m.cash; }
  });
  test("no action spends money that is not there", () => { const s = newGame("T", "#000", "toys", "hard", 2); s.cash = 1000; expect(A.build(s, 1, "factory", 0)).toBe("Not enough cash"); expect(A.openCity(s, "norhaven")).toBe("Not enough cash"); expect(s.cash).toBe(1000); });
  test("sixty days without cash is the end", () => { const s = newGame("T", "#000", "toys", "hard", 2); s.cash = -1e6; pass(s, 61); expect(s.over).toBe(true); });
  test("a focused brand grows, the wrong product for the wrong people does not", () => { const good = run({ industry: "beauty", cats: ["serum", "moisturizer"], targets: [1, 2], position: "premium", material: 2, ratio: 1.15, grow: true }, 720); const bad = run({ industry: "tech", cats: ["earbuds"], targets: [7], position: "young", material: 0, ratio: 1.4 }, 720); expect(companyValue(good)).toBeGreaterThan(6e6); expect(companyValue(bad)).toBeLessThan(1.5e6); });
});

describe("working for others", () => {
  const deal = (s: S) => ({ id: "dX", client: "C", color: "#000", cat: "cleanser", perDay: 100, price: 5, minQuality: 1, days: 90, daysLeft: 90, expires: s.day + 60, made: 0, missed: 0, earned: 0 });
  test("a contract fills a line and pays", () => { const s = newGame("T", "#000", "beauty", "easy", 3); A.build(s, 1, "factory", 1); const d = s.candidates.find((c) => c.role === "factory")!; A.hire(s, d.id, s.buildings[1].id); pass(s, 50); s.offers.push(deal(s)); expect(A.acceptDeal(s, "dX", s.buildings[1].lines[0].id)).toBeNull(); pass(s, 10); expect(s.deals[0].earned).toBeGreaterThan(1500); });
  test("they refuse poor quality", () => { const s = open(PLAN); s.offers.push({ ...deal(s), minQuality: 99 }); s.products[0].made = null; s.buildings[1].lines[0].job = null; expect(A.acceptDeal(s, "dX", s.buildings[1].lines[0].id)).toMatch(/quality 99/); });
});

test("the same seed and moves give the same company", () => { const a = run({ ...PLAN, grow: true }, 200), b = run({ ...PLAN, grow: true }, 200); expect(JSON.stringify(a)).toBe(JSON.stringify(b)); });
test("a saved company carries on exactly the same", () => { const a = run({ ...PLAN, grow: true }, 150); const b: S = JSON.parse(JSON.stringify(a)); pass(a, 90); pass(b, 90); expect(JSON.stringify(b)).toBe(JSON.stringify(a)); });
test("the adviser walks a new player through the opening", () => {
  const s = newGame("T", "#000", "food", "normal", 9); const first = () => advice(s)[0].id; expect(first()).toBe("brand"); A.createBrand(s, { name: "B", color: "#e2557b", mark: "circle", position: "everyday" }); expect(first()).toBe("factory"); A.build(s, 1, "factory", 1); expect(first()).toMatch(/^dir/);
  A.hire(s, s.candidates.find((c) => c.role === "factory")!.id, s.buildings[1].id); expect(first()).toBe("product"); add(s, { ...PLAN, industry: "food" }, "cookies"); expect(first()).toMatch(/^sell/); A.toggleListing(s, "valuemart", s.products[0].id, "aurelia"); expect(advice(s).some((t) => t.tone === "todo")).toBe(false); pass(s, 55); expect(advice(s).some((t) => t.id === "camp")).toBe(true);
});
test("recipes always add up to ten points", () => { const s = newGame("T", "#000", "food", "normal", 9); for (const c of CATEGORIES) for (let g = 0; g < SEGS.length; g++) expect(A.suggestDesign(s, c.id, [g]).reduce((a, b) => a + b, 0)).toBeCloseTo(1); });
