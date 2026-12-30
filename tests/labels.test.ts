// Quality, price and label have to fit together, and a label is judged by its brand (docs/GAME_LOOPS.md).
import { describe, expect, it } from "vitest";
import * as A from "../src/game/sim/actions";
import { PLAIN, usualPrice } from "../src/game/sim/data";
import { DEMANDS, acceptDays, apart, carries, gapTo, imageOf, labelOf, mixed, story, usualLabel } from "../src/game/sim/labels";
import { openProduct, reactions } from "../src/game/sim/launch";
import { funnel } from "../src/game/sim/market";
import { labelCost, repGoal } from "../src/game/sim/rules";
import { newGame, type S } from "../src/game/sim/state";
import { tick } from "../src/game/sim/tick";
import { CASES } from "../src/game/sim/cases";

const start = (position = "care") => { const s = newGame("Testa", "#4f9d4a", "food", "normal", 5, "free"); s.stage = 4; s.cash = 5e7; s.nextEvent = 1e9; A.createBrand(s, { name: "Testa", color: "#4f9d4a", mark: "leaf", position }); s.buildings.find((b) => b.kind === "hq")!.level = 2; return s; };
const add = (s: S, cat: string, o: { label?: string; by?: string; ratio?: number } = {}) => A.createProduct(s, { ...PLAIN, extras: [], brandId: s.brands[0].id, cat, name: cat, design: [.3, .4, .2, .1], material: 1, targets: [], made: { kind: "supplier", id: o.by ?? "atelier9" }, price: usualPrice(cat, 1) * (o.ratio ?? 1), label: o.label });
const run = (s: S, days: number) => { for (let i = 0; i < days; i++) { s.cash = Math.max(s.cash, 1e7); tick(s); s.event = null; s.grew = null; s.board = null; if (s.opening) openProduct(s, "quiet", null); } };
const sell = (s: S) => { for (const p of s.products) if (!s.listings.some((l) => l.product === p.id)) A.toggleListing(s, "bazaar", p.id, "aurelia"); run(s, 45); };
const natural = () => { const s = start(); for (const c of ["cookies", "coffee", "chocolate"]) expect(add(s, c, { label: "care" })).toBeNull(); sell(s); return s; };

describe("quality, price and label", () => {
  it("poor quality cannot be called premium, and the reason names both numbers", () => { const s = start(); expect(add(s, "cookies", { label: "premium", by: "basicline" })).toBe("Premium needs quality 50, this has 28"); expect(s.products.length).toBe(0); expect(add(s, "cookies", { label: "premium" })).toBeNull(); sell(s); expect(A.setLabel(s, s.products[0].id, "luxury")).toContain("Luxury needs quality 68"); });
  it("without a choice a product takes the brand's label, or the nearest one its quality can carry", () => { const s = start("premium"); add(s, "cookies"); add(s, "coffee", { by: "basicline" }); expect(s.products.map((p) => labelOf(p, s.brands[0]))).toEqual(["premium", "everyday"]); for (const q of [5, 30, 45, 60, 90]) expect(carries(usualLabel(s.brands[0], q), q)).toBe(true); });
  it("a premium label at a bargain price, or a bargain label at a high price, wins fewer people than a true one", () => { for (const [label, right, wrong] of [["premium", 1.1, .7], ["value", .95, 1.3]] as const) { const s = start(label); add(s, "cookies", { label, ratio: right }); sell(s); const p = s.products[0]; const want = () => [0, 1, 2, 3, 4, 5, 6, 7].reduce((a, g) => a + funnel(s, p, "aurelia", g).want, 0); const good = want(); expect(story(s.brands[0], label, p, p).every((x) => x.ok)).toBe(true); p.price = usualPrice("cookies", 1) * wrong; expect(want()).toBeLessThan(good - .3); expect(story(s.brands[0], label, p, p).find((x) => !x.ok)!.part).toBe("price"); } });
});
describe("the brand decides most of it", () => {
  it("three natural products, then a cheap one: it clashes, takes months, and then is accepted", () => {
    const s = natural(), b = s.brands[0]; expect(s.products.every((p) => !p.clash)).toBe(true); const gap = gapTo(b, "value"); expect(gap).toBeGreaterThan(.6); expect(acceptDays(gap)).toBeGreaterThan(90);
    expect(add(s, "cereal", { label: "value", ratio: .9 }) ?? "ok").toBe("ok"); const p = s.products[3]; const first = reactions(s, p, b).reduce((a, r) => a + r.score, 0); expect(reactions(s, p, b).some((r) => r.why.includes("from Testa?"))).toBe(true);
    sell(s); const left = p.clash!.left; expect(left).toBeGreaterThan(60); run(s, 20); expect(p.clash!.left).toBe(left - 20);
    A.startCampaign(s, { city: "aurelia", brandId: b.id, productId: p.id, groups: [6], medium: "social", message: 0, perDay: 100, days: 30 }); run(s, 10); expect(p.clash!.left).toBe(left - 40);
    run(s, left); expect(p.clash).toBeUndefined(); p.fresh = 1; expect(reactions(s, p, b).reduce((a, r) => a + r.score, 0)).toBeGreaterThan(first + .4); });
  it("it also blurs what the brand stood for, and that costs reputation", () => { const c = natural(); add(c, "cereal", { label: "value", ratio: .9 }); sell(c); run(c, 200); expect(imageOf(c.brands[0]).value).toBeGreaterThan(.1); expect(mixed(c.brands[0])).toBeGreaterThan(.1); const now = repGoal(c, c.brands[0])!; c.brands[0].image = { care: 1 }; expect(repGoal(c, c.brands[0])!).toBeGreaterThan(now + 1); const a = natural(); run(a, 200); expect(imageOf(a.brands[0])).toEqual({ care: 1 }); });
  it("labels close to each other do not clash", () => { expect(acceptDays(apart("care", "everyday"))).toBe(0); expect(acceptDays(apart("care", "premium"))).toBe(0); expect(acceptDays(apart("care", "value"))).toBeGreaterThan(0); });
  it("a brand can become something else when all its products do, slowly", () => { const s = natural(), b = s.brands[0], cash = s.cash; for (const p of s.products) expect(A.setLabel(s, p.id, "premium")).toBeNull(); expect(cash - s.cash).toBe(3 * labelCost(s)); run(s, 30); expect(b.position).toBe("care"); run(s, 250); expect(b.position).toBe("premium"); expect(s.products.every((p) => p.label === "premium")).toBe(true); });
});
describe("old games and missions", () => {
  it("a save without labels works on, with the brand's label", () => { const s = natural(); for (const p of s.products) { delete p.label; delete p.clash; } delete s.brands[0].image; const t = JSON.parse(JSON.stringify(s)) as S; run(t, 60); expect(t.products.map((p) => labelOf(p, t.brands[0]))).toEqual(["care", "care", "care"]); expect(t.products.some((p) => p.clash)).toBe(false); });
  it("every mission starts with a brand and products that fit, except the workshop, where quality is the task", () => { for (const c of CASES) { const s = c.make(); for (const p of s.products) { const b = s.brands[0], l = labelOf(p, b); expect([c.id, carries(l, p.quality)]).toEqual([c.id, c.id !== "workshop"]); expect(p.clash).toBeUndefined(); } } expect(DEMANDS.care.quality).toBeGreaterThan(30); });
});
