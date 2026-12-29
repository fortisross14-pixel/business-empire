import * as A from "../src/game/sim/actions";
import { PLAIN, CHAINS, CITIES, LOTS, cat, FACTORY, type IndustryId, CATEGORIES } from "../src/game/sim/data";
import { newGame, profitOf, type S } from "../src/game/sim/state";
import { tick } from "../src/game/sim/tick";
import { resolveEvent } from "../src/game/sim/events";
import { companyValue, avgSales, avgWanted, storageCap, storageUsed, mediaFor, monthlyCosts, creditLimit, productLimit } from "../src/game/sim/rules";
import { shares, marketSize } from "../src/game/sim/market";
import { openProduct } from "../src/game/sim/launch";
import { choosePlan, startBoard, takeGift } from "../src/game/sim/season";
/** Launch days and board meetings, without much thought. */
export function meet(s: S) { if (s.opening) openProduct(s, "quiet"); if (s.board === "report") { if (s.season!.gifts.length) takeGift(s, s.season!.gifts[0]); else startBoard(s); } if (s.board === "plan") choosePlan(s, 0, false); }

export interface Plan { industry: IndustryId; cats: string[]; targets: number[]; position: string; material: number; ratio: number; level?: S["level"]; seed?: number; grow?: boolean }
export function open(p: Plan): S {
  const s = newGame("Test", "#2f6fd0", p.industry, p.level ?? "normal", p.seed ?? 5);
  A.createBrand(s, { name: "Testa", color: "#e2557b", mark: "circle", position: p.position });
  A.build(s, 1, "factory", 0);
  A.hire(s, [...s.candidates].filter((c) => c.role === "factory").sort((a, b) => b.craft + b.drive - a.craft - a.drive)[0].id, s.buildings[1].id);
  add(s, p, p.cats[0]);
  return s;
}
export function add(s: S, p: Plan, c: string) {
  const line = s.buildings.flatMap((b) => b.lines).find((l) => !l.job); if (!line) return "no line";
  return A.createProduct(s, { brandId: s.brands[0].id, cat: c, name: c, design: A.suggestDesign(s, c, p.targets), material: p.material, price: Math.round(cat(c).price * p.ratio * 100) / 100, targets: p.targets, made: { kind: "factory", line: line.id }, ...PLAIN });
}
export const freeLot = (s: S, c: string, size: number) => { for (const d of [1, 4, 0, 3, 5, 2]) for (let i = 0; i < 5; i++) { const l = `${c}-${d}-${i}`; if (LOTS[i] === size && !s.shops.some((h) => h.lot === l) && !s.rivalShops.some((h) => h.lot === l)) return l; } };
/** A sensible player: lists where accepted, advertises to the target groups, reinvests. */
export function manage(s: S, p: Plan) {
  if (s.event) resolveEvent(s, 0);
  if (s.day % 10) return;
  const b = s.brands[0]; const live = s.products.filter((x) => x.active);
  const month = monthlyCosts(s).reduce((a, x) => a + x.amount, 0);
  const spare = s.cash - month * 2.5;
  for (const pr of live) for (const c of s.cities) for (const ch of CHAINS) if (spare > 60_000 && !s.listings.some((l) => l.chain === ch.id && l.product === pr.id && l.city === c) && !A.chainSays(s, ch.id, pr.id)) { A.toggleListing(s, ch.id, pr.id, c); break; }
  if (!s.shops.length && s.cash > 500_000) A.rentShop(s, freeLot(s, "aurelia", 1)!, b.id);
  for (const h of s.shops) for (const pr of live) if (!h.products.includes(pr.id)) A.toggleShelf(s, h.id, pr.id);
  const profit = s.months.length ? profitOf(s.months.at(-1)!.books) : 0;
  for (const c of s.cities) if (!s.campaigns.some((x) => x.city === c) && spare > 80_000 && live.some((x) => x.launched !== null)) {
    const pr = live[(s.day / 10) % live.length | 0]; const m = mediaFor(p.targets)[0].m; const best = pr.design.indexOf(Math.max(...pr.design));
    A.startCampaign(s, { city: c, brandId: b.id, productId: pr.id, groups: p.targets, medium: m.id, message: best, perDay: Math.min(6000, Math.max(900, spare / 250)), days: 60 });
  }
  if (!p.grow) return;
  if (s.web === 0 && spare > 200_000) A.upgradeWeb(s);
  if (s.offers.length) { const l = s.buildings.flatMap((f) => f.lines).filter((x) => !x.job); if (l.length > 0 && live.length >= p.cats.length) A.acceptDeal(s, s.offers[0].id, l[0].id); }
  if (s.licenceOffers.length) A.acceptLicence(s, s.licenceOffers[0].id);
  if (!s.chiefs.cmo && s.cash > 700_000) { const c = s.candidates.filter((x) => x.role === "cmo").sort((a, z) => z.craft - a.craft)[0]; if (c) A.hire(s, c.id); }
  const f = s.buildings.filter((x) => x.kind === "factory");
  const next = p.cats.find((c) => !s.products.some((x) => x.cat === c));
  if (next && live.length < productLimit(s)) add(s, p, next);
  const tight = live.some((x) => avgWanted(x) > avgSales(x) * 1.1) || (next && !f.some((x) => x.lines.some((l) => !l.job)));
  if (tight && profit > 0 && s.cash < 900_000 && s.loans.length < 2 && creditLimit(s) > 300_000) A.borrow(s, Math.min(creditLimit(s), 700_000));
  if (tight && profit > 0) { const u = f.find((x) => { const c = A.upgradeCost(x); return c !== null && c < s.cash - month * 1.5; }); if (u) A.upgrade(s, u.id); else if (spare > 800_000 && f.length < 5) { const plot = [1, 2, 3, 4, 5, 6, 7, 8].find((n) => n < s.plots && !s.buildings.some((x) => x.plot === n)); if (plot && !A.build(s, plot, "factory", 0)) { /* */ } } }
  for (const x of s.buildings) if (x.kind === "factory" && !x.director) { const c = s.candidates.filter((k) => k.role === "factory").sort((a, z) => z.craft + z.drive - a.craft - a.drive)[0]; if (c) A.hire(s, c.id, x.id); }
  if (storageUsed(s) > storageCap(s) * .85 && spare > 250_000) { const w = s.buildings.find((x) => x.kind === "warehouse"); if (w) { const c = A.upgradeCost(w); if (c && c < spare) A.upgrade(s, w.id); } else { const plot = [1, 2, 3, 4, 5].find((n) => !s.buildings.some((x) => x.plot === n)); if (plot) A.build(s, plot, "warehouse", 0); } }
  const nc = CITIES.find((c) => !s.cities.includes(c.id)); if (nc && spare > nc.entry + 500_000 && s.day > 360) A.openCity(s, nc.id);
  if (s.day % 30 === 0 && !next && spare > 500_000 && s.shops.length < 9) { const c = s.cities[(s.shops.length) % s.cities.length]; const l = freeLot(s, c, spare > 1_800_000 ? 2 : 1); if (l) A.rentShop(s, l, b.id); }
  const h = s.buildings[0]; const hc = A.upgradeCost(h); if (hc && spare > hc * 1.6 && live.length >= productLimit(s) - 1) A.upgrade(s, h.id);
}
export function run(p: Plan, days: number, log = false): S {
  const s = open(p);
  for (let i = 0; i < days && !s.over; i++) { tick(s); meet(s); manage(s, p); if (log && s.day % 90 === 0) { const m = s.months.at(-1)!; const pr = s.products[0]; console.log(`d${s.day} cash ${(s.cash / 1e3) | 0}k value ${(companyValue(s) / 1e6).toFixed(1)}M sales ${(m.books.sales / 1e3) | 0}k profit ${(profitOf(m.books) / 1e3) | 0}k mkt ${(m.books.marketing / 1e3) | 0}k rep ${s.brands[0].rep | 0} q ${pr.quality | 0} share ${s.products.map((x) => ((x.share.aurelia ?? 0) * 100).toFixed(1)).join("/")} shops ${s.shops.length} fac ${s.buildings.filter((b) => b.kind === "factory").map((b) => b.level).join("")} goals ${s.goals.length} stock ${pr.stock | 0} fill ${(avgSales(pr) / Math.max(.01, avgWanted(pr))).toFixed(2)}`); } }
  return s;
}
void FACTORY; void CATEGORIES; void shares; void marketSize; void creditLimit;
