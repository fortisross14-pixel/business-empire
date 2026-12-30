// Players for the two long games and the business cases: plain, sensible moves, no tricks.
import * as A from "../src/game/sim/actions";
import { EXTRAS, PLAIN, usualPrice, SHOPS, CHAINS, type IndustryId } from "../src/game/sim/data";
import { mediaFor, monthlyCosts, avgSales, avgWanted, creditLimit, productLimit, extraSlots, redesignCost, storageCap, storageUsed } from "../src/game/sim/rules";
import { locked } from "../src/game/sim/growth";
import { newGame, type S } from "../src/game/sim/state";
import { resolveEvent } from "../src/game/sim/events";
import { tick } from "../src/game/sim/tick";
import { freeLot, meet } from "./bot";
import { payMove, payShelf, setup } from "../src/game/sim/season";
import { faceCost, flashSale, learn } from "../src/game/sim/playbook";
import { collCost, covers, faults, giftOf, guess, newCollection, setGift, setWarranty, trendOf, collNext, typeOf, waiting, xmasOpen } from "../src/game/sim/goods";
import { styleOf } from "../src/game/sim/data";

export interface Way { industry: IndustryId; cats: string[]; targets: number[]; position: string; ratio: number; style?: string; loan?: number; level?: S["level"]; seed?: number; who?: string; seasons?: boolean; contacts?: string[] }
export const bills = (s: S) => monthlyCosts(s).reduce((a, x) => a + x.amount, 0);
export const make = (s: S, w: Way, c: string) => {
  const line = s.buildings.flatMap((b) => b.lines).find((l) => !l.job);
  return A.createProduct(s, { ...PLAIN, brandId: s.brands[0].id, cat: c, name: c, style: w.style ?? "clean", design: A.suggestDesign(s, c, w.targets), material: 1, price: Math.round(usualPrice(c, 1) * w.ratio * 100) / 100, targets: w.targets, made: line ? { kind: "factory", line: line.id } : { kind: "supplier", id: "makewell" } });
};
/** Sell wherever they say yes and advertise what the account allows. */
export function sellAndTell(s: S, targets: number[], share = .5, cap = 5000) {
  if (s.event) resolveEvent(s, 0); if (s.day % 5) return;
  const live = s.products.filter((p) => p.active);
  for (const p of live) for (const c of s.cities) for (const ch of CHAINS) if (s.cash > bills(s) * 1.5 + A.listingFee(s, ch.id) + 6_000 && !s.listings.some((l) => l.chain === ch.id && l.product === p.id && l.city === c) && !A.chainSays(s, ch.id, p.id)) A.toggleListing(s, ch.id, p.id, c);
  for (const c of s.cities) if (!s.campaigns.some((x) => x.city === c)) {
    const p = live.filter((x) => x.dev < 10)[(s.day / 5) % Math.max(1, live.length) | 0]; const spare = s.cash - bills(s) * 1.5 - 8_000; const day = Math.min(cap / s.cities.length, Math.floor(spare * share / 30 / 50) * 50); if (!p || day < 100) continue;
    const m = mediaFor(targets).find((x) => !locked(s, "media:" + x.m.id))!.m; A.startCampaign(s, { city: c, brandId: p.brandId, productId: p.id, groups: targets, medium: m.id, message: p.design.indexOf(Math.max(...p.design)), perDay: day, days: 30 });
  }
}
/** Looks after the one rule each type of goods has. */
export function tend(s: S, o: { cover?: number; gift?: number; warranty?: number; coll?: "basic" | "trend" | "no" } = {}) {
  for (const p of s.products) { if (!p.active || p.launched === null) continue; const t = typeOf(p);
    if (t === "food" && s.day % 30 === 0) A.setCover(s, p.id, o.cover ?? covers(s, p).map((c) => ({ c, g: guess(s, p, c) })).sort((a, b) => a.g.waste + a.g.empty * 1.5 - b.g.waste - b.g.empty * 1.5)[0].c);
    if (t === "toys" && xmasOpen(s) && giftOf(s, p) === null && o.gift !== -1) setGift(s, p.id, o.gift ?? 1);
    if (t === "tech") setWarranty(s, p.id, o.warranty ?? (faults(p) < .07 ? 2 : 1));
  }
  if (o.coll !== "no") { const l = waiting(s), y = trendOf(s, collNext(s.day)); for (const p of l) { const like = p.targets.reduce((a, g) => a + styleOf(y).fit[g], 0) >= 0; const k = o.coll ?? (like ? "trend" : "basic"); if (s.cash > collCost(s, p, k) * 2 && (p.stock < p.days.slice(-14).reduce((a, d) => a + d.u, 0) || s.day % 90 < 20)) newCollection(s, { [p.id]: k }); } }
}
export function grow(s: S, w: Way) {
  // Advertise from what is earned: about a sixth of last month's sales, a bit more while small.
  const last = s.months.at(-1)?.books.sales ?? 0; const day = Math.max(last / 6 / 30, 150);
  sellAndTell(s, w.targets, .5, day); if (s.day % 5) return; const live = s.products.filter((p) => p.active);
  const next = w.cats.find((c) => !s.products.some((p) => p.cat === c)); if (next && live.length < productLimit(s) && s.cash > 40_000) make(s, w, next);
  if (!s.shops.length && s.cash > 130_000) { const l = freeLot(s, "aurelia", 0); if (l) A.rentShop(s, l, s.brands[0].id); }
  if (!s.web && s.cash > 200_000) A.upgradeWeb(s);
  if (storageUsed(s) > storageCap(s) * .85 || live.some((p) => p.short === "room")) { const h = s.buildings.find((b) => b.kind === "warehouse"); if (!h && s.cash > 220_000) A.build(s, 5, "warehouse", 0); else if (h && h.ready <= s.day && h.level < 2 && s.cash > [900_000, 3e6][h.level]) A.upgrade(s, h.id); }
  const f = s.buildings.filter((b) => b.kind === "factory"); if (!f.length && s.cash > 520_000) A.build(s, 1, "factory", 0);
  for (const b of f) { if (!b.director) { const c = s.candidates.filter((x) => x.role === "factory").sort((a, z) => z.craft + z.drive - a.craft - a.drive)[0]; if (c) A.hire(s, c.id, b.id); } const free = b.ready <= s.day && b.lines.find((l) => !l.job); const p = live.find((x) => x.made?.kind === "supplier"); if (free && p) A.setMaker(s, p.id, { kind: "factory", line: free.id }); if (b.level < 1 && s.cash > 1_100_000) A.upgrade(s, b.id); }
  if (live.some((p) => avgWanted(p) > avgSales(p) * 1.1) && f.length && f.length < 4 && s.cash > 600_000) A.build(s, f.length + 1, "factory", 0);
}
export function start(mode: "founder" | "angel", w: Way): S {
  const s = newGame("Test", "#2f6fd0", w.industry, w.level ?? "normal", w.seed ?? 5, mode, w.who ?? ""); if (w.seasons) setup(s, w.contacts ?? []);
  A.createBrand(s, { name: "Testa", color: "#e2557b", mark: "circle", position: w.position }); if (w.loan) A.borrow(s, Math.min(w.loan, creditLimit(s))); make(s, w, w.cats[0]); return s;
}
export function play(s: S, days: number, each: (s: S) => void): S { for (let i = 0; i < days && !s.over && !s.won && !s.lost; i++) { tick(s); meet(s); each(s); } return s; }

/** One reasonable solution for each business case. */
export const SOLVE: Record<string, { open: (s: S) => void; day: (s: S) => void }> = {
  first: { open: (s) => { A.createBrand(s, { name: "Nine", color: "#e8912d", mark: "circle", position: "everyday" }); make(s, { industry: "food", cats: [], targets: [0, 1], position: "everyday", ratio: 1 }, "cookies"); }, day: (s) => sellAndTell(s, [0, 1]) },
  unknown: { open: (s) => { A.toggleListing(s, "bazaar", s.products[0].id, "aurelia"); A.toggleListing(s, "grandco", s.products[0].id, "aurelia"); }, day: (s) => sellAndTell(s, [2, 5], .7) },
  workshop: { open: (s) => { const p = s.products[0]; const c = s.candidates.filter((x) => x.role === "factory").sort((a, b) => b.craft + b.drive - a.craft - a.drive)[0]; A.hire(s, c.id, s.buildings[1].id); A.redesign(s, p.id, { design: A.suggestDesign(s, "plush", [3, 6]), material: 1, targets: [3, 6], style: "playful", extras: ["wash"] }); A.setPrice(s, p.id, 24); }, day: (s) => sellAndTell(s, [3, 6], .5, 700) },
  xmas: { open: (s) => { for (const p of s.products) setGift(s, p.id, 1.35); A.borrow(s, 100_000); }, day: (s) => sellAndTell(s, [3, 4], .3, 1500) },
  debt: { open: (s) => { A.sellBuilding(s, s.buildings[2].id); for (const l of ["aurelia-1-2", "aurelia-2-2"]) { const h = s.shops.find((x) => x.lot === l); if (h) A.closeShop(s, h.id); } }, day: (s) => { sellAndTell(s, [3, 4], .3); for (const l of [...s.loans]) if (s.cash > bills(s) * 2 + 60_000) { const keep = bills(s) * 1.5; const c = s.cash; s.cash = c - keep; A.repay(s, l.id); s.cash += keep; } } },
  flagship: { open: (s) => { const l = freeLot(s, "aurelia", 2)!; if (!A.rentShop(s, l, s.brands[0].id)) void SHOPS; }, day: (s) => { sellAndTell(s, [1, 5], .3); if (s.day % 30 === 0 && s.cash > 500_000) A.upgrade(s, s.buildings[1].id); if (s.day === 1) { const p = s.products[0]; A.redesign(s, p.id, { design: p.design, material: 3, targets: p.targets, style: "elegant", extras: [] }); } } },
  north: { open: (s) => { A.openCity(s, "norhaven"); }, day: (s) => { sellAndTell(s, [0, 1, 2], .5); if (s.cash > 400_000 && !s.web) A.upgradeWeb(s); if (s.day % 30 === 0 && s.cash > 400_000 && s.shops.length < 2) { const l = freeLot(s, "norhaven", 1); if (l) A.rentShop(s, l, s.brands[0].id); } } },
};

/** Plays the loops: answers wishes, answers rivals, learns plays. Still nothing clever. */
export function clever(s: S, w: Way) {
  if (s.season) {
    const ind = w.industry, l = s.wishes![ind], live = s.products.filter((p) => p.active);
    for (const id of ["sale", "names", "shelf", "tear", "preorder", "club", "samples", "only", "take"]) if ((s.ideas ?? 0) > 1) learn(s, id, (n) => String(n));
    const wished = (extras: string[], style: string, format: number, cat: string) => { const x = { extras: [...extras], style, format }; for (const g of [...w.targets, 3, 4, 2, 0, 7]) { const [a, b] = l[g].known ? l[g].k.split(":") : ["", ""]; if (a === "style" && x.style === "clean") x.style = b; if (a === "extra" && x.extras.length < extraSlots(s) && !x.extras.includes(b) && EXTRAS[ind].find((e) => e.id === b)!.know <= s.knowhow[cat]) x.extras.push(b); } return x; };
    if (s.day % 5 === 0) for (const p of live) { if (p.launched === null || p.again) continue; const m = s.moves!.find((x) => x.state === "coming" && x.kind === "copy" && x.product === p.id); const x = wished(p.extras, p.style, p.format, p.cat); const better = x.extras.length > p.extras.length || x.style !== p.style; if ((m || p.copied || (better && s.day - (p.verdict?.day ?? 0) > 60)) && s.cash > redesignCost(s) * 2.5) A.redesign(s, p.id, { design: A.suggestDesign(s, p.cat, p.targets), material: p.material, targets: p.targets, style: x.style, extras: x.extras, model: p.model, face: !p.face && s.faces!.length && s.book!.includes("names") && s.cash > faceCost(s) * 4 ? s.faces![0] : undefined }); }
    for (const m of s.moves!) if (m.state === "coming") { if (m.kind === "shelf" && s.cash > payShelf(s, m) * 2) payMove(s, m.id); if (m.kind === "ads" && m.day - s.day < 3 && s.cash > 30_000) { const p = live.find((x) => x.id === m.product); if (p) A.startCampaign(s, { city: m.city!, brandId: p.brandId, productId: p.id, groups: [m.seg!], medium: "social", message: 0, perDay: 300, days: 30 }); } if (m.kind === "price" && m.day - s.day < 2) flashSale(s, m.product!); }
  }
  tend(s); grow(s, w);
}
