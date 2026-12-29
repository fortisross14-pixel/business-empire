// The loops from docs/GAME_LOOPS.md: nothing useless, nothing without an answer, nothing lost.
import { describe, expect, it } from "vitest";
import * as A from "../src/game/sim/actions";
import { contact, CONTACTS, freeStars, joinLegacy, noLegacy } from "../src/game/sim/contacts";
import { BRAND_COLORS, CATEGORIES, EXTRAS, FIRST, MODELS, RIVALS, SECOND_COLORS, WOMEN, rivalSecond, secondFor } from "../src/game/sim/data";
import { faces } from "../src/game/sim/faces";
import { openProduct, openingSays, OPENINGS, reactions } from "../src/game/sim/launch";
import { PLAYS, askGroups, faceCost, faceSays, flashSale, learn, setClub, takeCost, takeover, teardown } from "../src/game/sim/playbook";
import { SEASON, choosePlan, handOver, moveDue, partStars, payMove, runStars, setup, startBoard, takeGift, type Move } from "../src/game/sim/season";
import { facesFor, isWoman, newGame, type S } from "../src/game/sim/state";
import { tick } from "../src/game/sim/tick";
import { clever, grow, play, start as open, type Way } from "./players";
import { meet } from "./bot";

const start = (contacts: string[] = [], seed = 5) => { const s = setup(newGame("Testa", "#d9402f", "food", "normal", seed, "founder", "maker"), contacts, "r1"); A.createBrand(s, { name: "Testa", color: "#d9402f", mark: "leaf", position: "everyday" }); return s; };
const add = (s: S, o: object = {}) => { const e = A.createProduct(s, { brandId: s.brands[0].id, cat: "cookies", name: "Cookies", design: A.suggestDesign(s, "cookies", [3]), material: 1, targets: [3], made: { kind: "supplier", id: "makewell" }, price: 4.2, effort: 1, model: 0, style: "clean", extras: [], format: 1, ...o } as never); expect(e).toBeNull(); const p = s.products.at(-1)!; expect(A.toggleListing(s, "bazaar", p.id, s.cities[0])).toBeNull(); return p; };
const COOKIES: Way = { industry: "food", cats: ["cookies", "coffee", "chocolate"], targets: [0, 1], position: "everyday", ratio: 1 };
const ready = (s: S) => { for (let i = 0; i < 80 && !s.opening; i++) { tick(s); s.event = null; } return s.products.at(-1)!; };

describe("launch, the core verb", () => {
  it("stops the clock, answers in hearts, and the same product gets the same answer", () => { const s = start(); add(s); const p = ready(s); expect(s.opening).toBe(p.id); const want = reactions(s, p, s.brands[0]).map((r) => r.heart); const d = s.day; tick(s); expect(s.day).toBe(d); expect(openProduct(s, "quiet", 3)).toBeNull(); expect(p.verdict!.hearts).toEqual(want); expect(p.verdict!.why.every(Boolean)).toBe(true); expect(s.opening).toBeNull(); });
  it("an answered wish wins that group", () => { const s = start(); s.knowhow.cookies = 60; const w = s.wishes!.food[3]; w.k = "style:playful"; const a = add(s); ready(s); const plain = reactions(s, a, s.brands[0])[3].score; a.style = "playful"; expect(reactions(s, a, s.brands[0])[3].score).toBeGreaterThan(plain + .05); });
  it("openings that must be learned are refused until then", () => { const s = start(); add(s); const p = ready(s); for (const o of OPENINGS) if (o.play) { expect(openProduct(s, o.id, 3)).toBeTruthy(); expect(s.opening).toBe(p.id); s.book!.push(o.play); s.cash = 1e6; expect(openingSays(s, p, o.id) ?? "").not.toMatch(/Learn/); } });
});
describe("ideas", () => {
  it("every play costs ideas, is learned once, and opens something that worked before only as a refusal", () => { for (const p of PLAYS) { const s = start(); s.stage = p.stage; s.ideas = p.ideas - 1; expect(learn(s, p.id, String)).toBeTruthy(); s.ideas = p.ideas; expect(learn(s, p.id, String)).toBeNull(); expect(s.ideas).toBe(0); s.ideas = 9; expect(learn(s, p.id, String)).toBeTruthy(); expect(s.ideas).toBe(9); } });
  it("there is still something to spend them on when the book is full", () => { const s = start(); s.stage = 4; s.cash = 1e8; s.book = PLAYS.map((p) => p.id); s.ideas = 2; expect(askGroups(s, "cookies", [0, 1])).toBeNull(); expect(s.ideas).toBe(1); const r = s.rivals.find((x) => x.industry === "food")!; const k = s.knowhow.cookies; add(s); expect(teardown(s, r.id)).toBeNull(); expect(s.ideas).toBe(0); expect(Object.values(s.knowhow).some((x) => x > k)).toBe(true); });
  it("the plays do what they say", () => { const s = start(); s.stage = 4; s.cash = 1e8; s.book = PLAYS.map((p) => p.id); add(s); const p = ready(s); openProduct(s, "quiet", null); const was = p.price; expect(flashSale(s, p.id)).toBeNull(); expect(p.price).toBeLessThan(was); expect(flashSale(s, p.id)).toBeTruthy(); for (let i = 0; i < 20; i++) { tick(s); s.event = null; s.grew = null; if (s.board) break; } expect(p.price).toBe(was); expect(setClub(s, s.brands[0].id, 3)).toBeNull(); expect(s.brands[0].club).toBe(3); const r = s.rivals.find((x) => x.industry === "food")!, cost = takeCost(s, r.id), cash = s.cash; expect(takeover(s, r.id)).toBeNull(); expect(s.cash).toBe(cash - cost); expect(s.rivals.some((x) => x.id === r.id)).toBe(false); });
});
describe("seasons", () => {
  it("run 90 days, then report, reward and three plans", () => { const s = start(); add(s); for (let i = 0; i < 300 && !s.board; i++) { if (s.opening) openProduct(s, "quiet", 3); s.event = null; s.grew = null; tick(s); } expect(s.board).toBe("report"); expect(s.day - s.season!.start).toBe(SEASON); const n = s.season!.n; if (s.season!.plan!.done && s.season!.gifts.length) expect(takeGift(s, s.season!.gifts[0])).toBeNull(); else startBoard(s); expect(s.board).toBe("plan"); expect(s.season!.offers).toHaveLength(3); expect(new Set(s.season!.offers.map((o) => o.kind)).size).toBe(3); expect(choosePlan(s, 1, true)).toBeNull(); expect(s.board).toBeNull(); expect(s.season!.n).toBe(n + 1); });
  it("every kind of rival move can be stopped, and says how", () => {
    for (const kind of ["copy", "shelf", "ads", "price"] as const) { const s = start(); s.stage = 2; s.cash = 1e6; s.knowhow.cookies = 60; s.book = ["sale", "shelf"]; add(s); const p = ready(s); openProduct(s, "quiet", 3); for (let i = 0; i < 20; i++) { tick(s); s.event = null; s.grew = null; } const r = s.rivals.find((x) => x.industry === "food")!; const before = s.ideas!; const m: Move = { id: "t", rival: r.id, kind, day: s.day + 12, state: "coming", product: p.id, version: p.version, chain: "bazaar", city: "aurelia", seg: 3 }; s.moves = [m]; expect(moveDue(s)).toHaveLength(1);
      if (kind === "copy") expect(A.redesign(s, p.id, { design: p.design, material: 1, targets: [3], style: "playful", extras: [], model: 0 })).toBeNull();
      if (kind === "shelf") expect(payMove(s, "t")).toBeNull();
      if (kind === "ads") { p.style = "playful"; for (const c of Object.values(s.brands[0].know)) c.fill(.9); expect(A.startCampaign(s, { city: "aurelia", brandId: s.brands[0].id, productId: p.id, groups: [3], medium: "promo", message: 0, perDay: 800, days: 30 } as never)).toBeNull(); }
      if (kind === "price") expect(flashSale(s, p.id)).toBeNull();
      for (let i = 0; i < 25 && s.moves!.some((x) => x.id === "t" && x.state === "coming"); i++) { if (s.opening) openProduct(s, "quiet", null); if (s.board) meet(s); tick(s); s.event = null; s.grew = null; } expect([kind, m.state]).toEqual([kind, "stopped"]); expect(s.ideas!).toBeGreaterThan(before); } });
  it("listening to customers and rivals pays, and a wrong start stays small", () => {
    const sum = (s: S) => s.months.slice(-12).reduce((a, m) => a + m.books.sales, 0); let good = 0, plain = 0;
    for (const seed of [5, 11, 23]) { const w: Way = { ...COOKIES, seed, seasons: true }; const a = play(open("founder", w), 1080, (x) => clever(x, w)), b = play(open("founder", w), 1080, (x) => grow(x, w)); expect(a.lost || a.over).toBeFalsy(); expect(a.cash).toBeGreaterThan(0); expect(a.season!.n).toBeGreaterThanOrEqual(11); good += sum(a); plain += sum(b); }
    const w: Way = { industry: "tech", cats: ["earbuds"], targets: [7], position: "young", ratio: 1.5, seasons: true }; const bad = play(open("founder", w), 1080, (x) => clever(x, w)); if (process.env.SHOW) console.log(good, plain, sum(bad)); expect(good).toBeGreaterThan(plain * 1.3); expect(sum(bad)).toBeLessThan(good / 3 / 3);
  });
});
describe("what lasts", () => {
  it("handing over ends the company and pays stars by stage", () => { const s = start(); s.stage = 3; expect(partStars(s)).toBe(4); s.board = "plan"; expect(handOver(s)).toBeNull(); expect(s.gone).toBe(4); expect(Object.values(runStars(s)).reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(4); });
  it("two copies of the address book join without losing or doubling", () => { const a = { runs: { r1: 3 }, owned: ["writer"] }, b = { runs: { r1: 2, r2: 4 }, owned: ["writer", "spy", "nobody"] }; const j = joinLegacy(a, b); expect(j.runs).toEqual({ r1: 3, r2: 4 }); expect(j.owned.sort()).toEqual(["spy", "writer"]); expect(joinLegacy(j, j)).toEqual(j); expect(freeStars({ first: 2 }, j)).toBe(2 + 7 - contact("writer")!.stars - contact("spy")!.stars); expect(freeStars({}, noLegacy())).toBe(0); });
  it("every contact changes the start", () => { const plain = JSON.stringify({ ...start(), contacts: 0 }); for (const c of CONTACTS) { const s = start([c.id]); if (c.id === "landlady") { s.stage = 2; const cash = s.cash; expect(A.rentShop(s, "aurelia-0-0", s.brands[0].id)).toBeNull(); expect(s.cash).toBe(cash); continue; } expect([c.id, !!c.opens || JSON.stringify({ ...s, contacts: 0 }) !== plain]).toEqual([c.id, true]); expect(c.look).toMatch(/^person-/); } });
  it("an old long game gets seasons and keeps everything it had", () => { const old = play(open("founder", COOKIES), 200, (x) => grow(x, COOKIES)); const cash = old.cash, n = old.products.length, st = old.stage; const s = setup(JSON.parse(JSON.stringify(old)) as S); expect(s.cash).toBe(cash); expect(s.products).toHaveLength(n); expect(s.stage).toBe(st); for (let i = 0; i < 100; i++) { meet(s); tick(s); s.event = null; s.grew = null; } expect(s.season).toBeTruthy(); });
});
describe("famous names and versions", () => {
  it("50 names, each with a crowd for and against", () => { expect(faces()).toHaveLength(50); expect(new Set(faces().map((f) => f.name)).size).toBe(50); for (const f of faces()) expect(Math.max(...f.fit)).toBeGreaterThan(.2); });
  it("a name needs the play, an offer and money", () => { const s = start(); expect(faceSays(s, faces()[0].id)).toBeTruthy(); s.book = ["names"]; expect(faceSays(s, faces()[0].id)).toBeTruthy(); s.faces = [faces()[0].id]; s.cash = faceCost(s) + 1; expect(faceSays(s, faces()[0].id)).toBeNull(); });
  it("all 40 products come in five versions", () => { for (const c of CATEGORIES) expect([c.id, MODELS[c.id]?.length]).toEqual([c.id, 5]); for (const e of Object.values(EXTRAS)) expect(e.length).toBeGreaterThan(3); expect([...WOMEN].every((n) => FIRST.includes(n))).toBe(true); });
});
describe("people and pictures", () => {
  it("there are as many portraits as the game counts on, and applicants look different", async () => { const { portraits, hasArt } = await import("../src/game/render/pictures"); for (const r of ["factory", "cmo", "coo", "cfo", "cto"] as const) for (const w of [true, false]) expect([r, w, portraits.filter((p) => p.id.startsWith(`person-${r}-`) && p.sex === (w ? "f" : "m") && !["person-cto-5", "person-cto-10"].includes(p.id)).length]).toEqual([r, w, facesFor(r, w)]); for (const f of faces()) expect([f.id, hasArt(f.id)]).toEqual([f.id, true]); for (const c of CONTACTS) expect([c.id, hasArt(c.look)]).toEqual([c.id, true]);
    for (let seed = 1; seed < 30; seed++) { const s = start([], seed); const l = s.candidates.filter((c) => c.role === "factory").map((c) => `${isWoman(c.name)}${c.look % 10}`); expect(new Set(l).size).toBe(l.length); } });
});
describe("two brand colors", () => {
  it("every brand, old or new, has two different ones, and rivals do not share a pair", () => {
    for (const c of BRAND_COLORS) { expect(SECOND_COLORS).toContain(secondFor(c)); expect(secondFor(c)).not.toBe(c); } const pairs = RIVALS.map((r) => r.color + rivalSecond(r)); expect(new Set(pairs).size).toBe(RIVALS.length); for (const r of RIVALS) expect(rivalSecond(r)).not.toBe(r.color); for (const c of BRAND_COLORS) expect(pairs).not.toContain(c + secondFor(c)); });
  it("changing them is free and changes nothing else", () => { const s = start(), b = s.brands[0], cash = s.cash, rep = b.rep; expect(A.redress(s, b.id, { color: "#2f6fd0", second: "#2f6fd0", mark: "star" })).toBeTruthy(); expect(A.redress(s, b.id, { color: "#2f6fd0", second: "#ffffff", mark: "star" })).toBeNull(); expect([b.color, b.second, b.mark, s.color, s.cash, b.rep]).toEqual(["#2f6fd0", "#ffffff", "star", "#2f6fd0", cash, rep]); });
});
