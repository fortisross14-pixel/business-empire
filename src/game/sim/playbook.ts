// Ideas are the scarce resource. They buy plays: new ways to launch, to sell and to deal with rivals.
import { SEGS, cat, chain, city, cityGroup, position, LOTS, parseLot, rivalSecond } from "./data";
import { newWish } from "./launch";
import { ROYALTY, faceCost, faceOf } from "./faces";
import { clamp, nid, pick, say, type Listing, type Product, type S } from "./state";
import { listingFee } from "./actions";

export interface Play { id: string; row: number; name: string; line: string; where: string; ideas: number; stage: number; icon: string }
export const ROWS = ["Launching", "Fame", "Rivals"];
export const PLAYS: Play[] = [
  { id: "samples", row: 0, name: "Free samples", line: "Open a launch to every group, and hear one more wish", where: "On launch day", ideas: 2, stage: 0, icon: "tag" },
  { id: "preorder", row: 0, name: "Pre-orders", line: "Cash on launch day. A bad launch costs trust", where: "On launch day", ideas: 3, stage: 0, icon: "coin" },
  { id: "only", row: 0, name: "Exclusive", line: "One chain pays and pushes it, the others wait 90 days", where: "On launch day", ideas: 3, stage: 1, icon: "deals" },
  { id: "sale", row: 1, name: "Flash sale", line: "30% off for two weeks. Empties shelves, dents the name", where: "In Products", ideas: 2, stage: 0, icon: "chart" },
  { id: "club", row: 1, name: "Club", line: "One group never gets tired of your brand", where: "In Marketing", ideas: 3, stage: 1, icon: "people" },
  { id: "names", row: 1, name: "Famous names", line: "Put a hero, a singer or a goalkeeper on a product", where: "In the product designer", ideas: 4, stage: 1, icon: "star" },
  { id: "tear", row: 2, name: "Teardown", line: "Take a rival's product apart and learn from it", where: "In Market, 1 idea each time", ideas: 2, stage: 1, icon: "lab" },
  { id: "shelf", row: 2, name: "Shelf deal", line: "Pay a chain once, and no rival can push you out", where: "In Stores", ideas: 3, stage: 2, icon: "stores" },
  { id: "take", row: 2, name: "Takeover", line: "Buy a rival, its brand and its shops", where: "In Market", ideas: 5, stage: 3, icon: "finance" },
];
export const knowsPlay = (s: S, id: string) => !!s.book?.includes(id);
export function learn(s: S, id: string, stageName: (n: number) => string): string | null {
  const p = PLAYS.find((x) => x.id === id)!; if (knowsPlay(s, id)) return "You know this already"; if (s.stage < p.stage) return `Opens at stage “${stageName(p.stage)}”`;
  if ((s.ideas ?? 0) < p.ideas) return `Needs ${p.ideas} ideas`; s.ideas! -= p.ideas; s.book!.push(id); say(s, "good", `New in your playbook: ${p.name}.`); return null;
}
const NO_MONEY = "Not enough cash";

// ---------- test group ----------
/** One idea: the chosen groups tell their wish before the product exists. */
export function askGroups(s: S, catId: string, groups: number[]): string | null {
  const l = s.wishes?.[cat(catId).industry]; if (!l) return "Not here"; const open = groups.filter((g) => !l[g].known); if (!groups.length) return "Choose your target groups first"; if (!open.length) return "You already know what they wish for";
  if (!s.ideas) return "You need an idea for this"; s.ideas--; open.forEach((g) => (l[g].known = true)); return null;
}

// ---------- flash sale ----------
export function flashSale(s: S, id: string): string | null {
  const p = s.products.find((x) => x.id === id)!; if (!knowsPlay(s, "sale")) return "Learn it in Ideas first"; if (p.sale) return "The sale is already running"; if (p.launched === null) return "Launch it first"; if (p.lastSale !== undefined && s.day - p.lastSale < 90) return `Too soon. Again in ${90 - s.day + p.lastSale} days`;
  p.sale = { until: s.day + 14, was: p.price }; p.lastSale = s.day; p.price = Math.round(p.price * 70) / 100; const b = s.brands.find((x) => x.id === p.brandId)!; b.rep = clamp(b.rep - 2, 0, 100); for (const c of s.cities) p.know[c] = p.know[c].map((k) => k + .03 * (1 - k)); say(s, "good", `${p.name}: 30% off for two weeks.`); return null;
}

// ---------- club ----------
export const clubCost = (s: S, brandId: string, g: number) => { const b = s.brands.find((x) => x.id === brandId)!; return Math.round(s.cities.reduce((a, c) => a + b.know[c][g] * cityGroup(c, g), 0) * .06 / 10) * 10; };
export function setClub(s: S, brandId: string, g: number | undefined): string | null { if (!knowsPlay(s, "club")) return "Learn it in Ideas first"; s.brands.find((x) => x.id === brandId)!.club = g; if (g !== undefined) say(s, "good", `${SEGS[g].name} have their own club now.`); return null; }

// ---------- famous names ----------
export const faceSays = (s: S, id: string | undefined): string | null => (!id ? null : !knowsPlay(s, "names") ? "Learn famous names in Ideas first" : !s.faces?.includes(id) ? "Their agent is not offering this name now" : null);
export function putFace(s: S, p: Product, id: string) { p.face = { id, until: s.day + 360 }; s.faces = s.faces!.filter((x) => x !== id); say(s, "good", `${faceOf(id)!.name} is on ${p.name} for a year.`); }
export const royaltyOf = (p: Product) => (p.face ? ROYALTY : 0);
export { faceCost };

// ---------- shelves ----------
export const safeCost = (s: S, l: Listing) => Math.round((8_000 + chain(l.chain).fee * 1.5) * [1, 1, 1.5, 2.5, 4][s.stage] / 500) * 500;
export function makeSafe(s: S, l: Listing): string | null { if (!knowsPlay(s, "shelf")) return "Learn it in Ideas first"; if (l.safe) return "Already safe"; const c = safeCost(s, l); if (s.cash < c) return NO_MONEY; s.cash -= c; s.month.books.fees += c; l.safe = true; say(s, "good", `${chain(l.chain).name} in ${city(l.city).name}: the shelf is yours.`); return null; }

// ---------- rivals ----------
export function teardown(s: S, rivalId: string): string | null {
  const r = s.rivals.find((x) => x.id === rivalId)!; if (!knowsPlay(s, "tear")) return "Learn it in Ideas first"; if (!s.ideas) return "You need an idea for this"; const mine = s.products.filter((p) => p.active && cat(p.cat).industry === r.industry); if (!mine.length) return "You make nothing like it";
  s.ideas--; r.open = true; const c = mine.sort((a, b) => s.knowhow[a.cat] - s.knowhow[b.cat])[0].cat; s.knowhow[c] = Math.min(100, s.knowhow[c] + 8); const l = s.wishes![r.industry], open = SEGS.map((_, g) => g).filter((g) => !l[g].known); const g = open.length ? pick(s, open) : -1; if (g >= 0) l[g].known = true;
  say(s, "good", `${r.name} taken apart: know-how in ${cat(c).name.toLowerCase()} +8${g >= 0 ? `, and a wish of ${SEGS[g].name.toLowerCase()}` : ""}.`); return null;
}
/** A rival's name, its fame and its shops. Every purchase makes the next owner ask for more. */
export const takeCost = (s: S, id: string) => { const r = s.rivals.find((x) => x.id === id)!; return Math.round((1_200_000 + r.know * r.quality * 55_000) * (1 + (s.bought ?? 0) * .4) / 50_000) * 50_000; };
export function takeover(s: S, id: string): string | null {
  if (!knowsPlay(s, "take")) return "Learn it in Ideas first"; const r = s.rivals.find((x) => x.id === id)!, cost = takeCost(s, id); if (s.cash < cost) return NO_MONEY; s.cash -= cost; s.month.books.invested += cost;
  const know = Object.fromEntries(Object.entries(s.brands[0]?.know ?? {}).map(([c]) => [c, SEGS.map((_, g) => clamp(r.know * (.5 + position(r.position).fit[g] * .5), .02, .8))])) as Product["know"];
  const b = { id: nid(s, "b"), name: r.name, color: r.color, second: rivalSecond(r), mark: "square" as const, position: r.position, rep: 30 + r.quality * .35, know, born: s.day }; s.brands.push(b);
  const lots = s.rivalShops.filter((x) => x.rival === id && s.cities.includes(parseLot(x.lot).city)); for (const x of lots) s.shops.push({ id: nid(s, "s"), lot: x.lot, brandId: b.id, format: LOTS[parseLot(x.lot).index], products: [], ready: s.day + 7, takings: 0, profit: 0, month: 0, last: 0, lastProfit: 0 });
  s.rivalShops = s.rivalShops.filter((x) => x.rival !== id); s.rivals = s.rivals.filter((x) => x !== r); s.moves = s.moves?.filter((m) => m.rival !== id); s.bought = (s.bought ?? 0) + 1; s.newcomer = (s.season?.n ?? 0) + 2;
  say(s, "good", `${r.name} is yours${lots.length ? `, with ${lots.length} shop${lots.length > 1 ? "s" : ""}. Put something on the shelves` : ""}.`); return null;
}
export { newWish };
