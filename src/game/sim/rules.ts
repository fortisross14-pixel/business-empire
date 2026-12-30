// Numbers derived from the state: quality, costs, capacity, limits, company value, campaign estimates.
import { CATEGORIES, SUPPLIERS, EFFORT, PLAIN, TIER, shapeCost, tierOf, usualPrice, type Shape, FACTORY, HOUSE_STORAGE, HQ_CHIEFS, HQ_PRODUCTS, LAB_SPEED, MATERIALS, MEDIA, SEGS, STUDIO_POWER, supplierOf, WAREHOUSE_STORAGE, WEB, SHOPS, PARK, cat, cityGroup, industryOf, lotRent, medium, type CityId } from "./data";
import { SMALL, locked } from "./growth";
import { clubCost } from "./playbook";
import { blur } from "./labels";
import { atStores, goalOf, roomFor } from "./goods";
import { clamp, profitOf, type Brand, type Building, type Line, type MadeBy, type Person, type Product, type S } from "./state";

export const person = (s: S, id: string | null | undefined): Person | undefined => (id ? s.people.find((p) => p.id === id) : undefined);
export const chief = (s: S, r: "cfo" | "cmo" | "coo" | "cto") => person(s, s.chiefs[r]);
export const ready = (s: S, b: { ready: number }) => b.ready <= s.day;
export const lineOf = (s: S, id: string): { f: Building; line: Line } | undefined => { for (const f of s.buildings) for (const line of f.lines) if (line.id === id) return { f, line }; };
export const madeByFactory = (s: S, p: Pick<Product, "made">) => (p.made?.kind === "factory" ? lineOf(s, p.made.line)?.f : undefined);
export const parkLevel = (s: S, k: "warehouse" | "lab" | "studio") => { const b = s.buildings.find((x) => x.kind === k && ready(s, x)); return b ? b.level : -1; };
export const hq = (s: S) => s.buildings.find((b) => b.kind === "hq")!;
export const chiefSeats = (s: S) => HQ_CHIEFS[hq(s).level];
export const productLimit = (s: S) => (s.stage < 2 ? s.stage + 1 : HQ_PRODUCTS[hq(s).level]);

/** What is being made. Contract work and quick estimates leave size, look and specials out. */
export type Spec = { made: MadeBy; material: number; cat: string } & Partial<Omit<Shape, "cat">> & { effort?: number };
const shaped = (o: Spec): Shape => ({ ...PLAIN, ...o });
export const usual = (o: { cat: string; format?: number }) => usualPrice(o.cat, o.format ?? 1);
export interface QualityPart { name: string; pts: number; max: number; hint: string }
/** Quality is a plain sum the player can read. */
export function qualityParts(s: S, o: Spec): QualityPart[] {
  const know: QualityPart = { name: "Know-how", pts: Math.round(s.knowhow[o.cat] * .12), max: 12, hint: "Research, and time spent making it" };
  const e = EFFORT[o.effort ?? 1]; const dev: QualityPart[] = e.quality ? [{ name: "Development", pts: e.quality, max: 6, hint: e.name }] : [];
  if (o.made?.kind === "supplier") {
    const sup = supplierOf((o.made as any).id);
    return [{ name: sup.name, pts: sup.quality, max: 60, hint: "Fixed by the supplier" }, ...dev];
  }
  const f = madeByFactory(s, o);
  const d = person(s, f?.director);
  return [
    { name: "Machines", pts: f ? FACTORY[f.level].machines : 0, max: 48, hint: f ? `${FACTORY[f.level].name}: a bigger investment means better machines` : "Choose a factory" },
    { name: "Director", pts: d ? Math.round(d.craft * 3.6) + (d.trait === "perfectionist" ? 5 : 0) : 0, max: 23, hint: d ? d.name : "No director yet" },
    { name: "Materials", pts: MATERIALS[o.material].quality, max: 21, hint: MATERIALS[o.material].name },
    know, ...dev,
  ];
}
export const qualityOf = (s: S, o: Spec) => clamp(qualityParts(s, o).reduce((a, p) => a + p.pts, 0), 1, 100);

/** The best quality anybody could make for us today. */
export function reach(s: S): number {
  const cats = CATEGORIES.filter((c) => c.industry === s.industry), best = SUPPLIERS.filter((x) => !locked(s, "supplier:" + x.id)).map((x) => x.quality + EFFORT[2].quality);
  for (const b of s.buildings) if (b.kind === "factory") for (const c of cats) best.push(qualityOf(s, { made: { kind: "factory", line: b.lines[0].id }, material: 3, cat: c.id, effort: 2 }));
  return Math.max(...best);
}

export function unitCostOf(s: S, o: Spec): number {
  const base = cat(o.cat).cost * shapeCost(shaped(o));
  const mood = s.costs.until > s.day ? s.costs.mult : 1;
  if (o.made?.kind === "supplier") return base * supplierOf((o.made as any).id).cost * mood;
  const f = madeByFactory(s, o);
  if (!f) return base * MATERIALS[o.material].cost;
  const d = person(s, f.director);
  return base * MATERIALS[o.material].cost * FACTORY[f.level].cost * mood * (d ? 1.09 - d.drive * .04 : 1.15) * (d?.trait === "costhawk" ? .94 : 1);
}
/** Retail value one line of this factory makes per day. No director: half speed. */
export function lineOutput(s: S, f: Building): number {
  const d = person(s, f.director);
  return FACTORY[f.level].out * (d ? .78 + d.drive * .1 : .5) * (d?.trait === "pacesetter" ? 1.15 : 1) * (d?.trait === "perfectionist" ? .9 : 1);
}
export function unitsPerDay(s: S, o: { made: MadeBy; cat: string; format?: number }): number {
  if (o.made?.kind === "supplier") return supplierOf((o.made as any).id).out / usual(o);
  const f = madeByFactory(s, o);
  return f && ready(s, f) ? lineOutput(s, f) / usual(o) : 0;
}

export const storageCap = (s: S) => { const l = parkLevel(s, "warehouse"); return HOUSE_STORAGE + (l >= 0 ? WAREHOUSE_STORAGE[l] : 0); };
export const storageUsed = (s: S) => s.products.reduce((a, p) => a + (p.stock - atStores(s, p)) * usual(p) * roomFor(p), 0);
export const avgSales = (p: Product, n = 14) => { const x = p.days.slice(-n); return x.length ? x.reduce((a, d) => a + d.u, 0) / x.length : 0; };
export const avgWanted = (p: Product, n = 14) => { const x = p.days.slice(-n); return x.length ? x.reduce((a, d) => a + d.u + d.lost, 0) / x.length : 0; };
/** Stock the factory aims for: the chosen days of cover, never less than a sensible first batch. */
export const stockGoal = (s: S, p: Product) => goalOf(s, p);

/** Without a lab, one course at a time with outside teachers. */
export const labSlots = (s: S) => parkLevel(s, "lab") + 2;
export const extraSlots = (s: S) => (parkLevel(s, "lab") >= 1 ? 3 : 2);
export const labSpeed = (s: S) => { const l = parkLevel(s, "lab"); const c = chief(s, "cto"); return (l >= 0 ? LAB_SPEED[l] : .75) * (1 + (c ? c.craft * .1 : 0)); };
export const PROJECT_DAYS = 90;
export const projectCost = (s: S, c: string) => Math.round((40_000 + s.knowhow[c] * 2_600) * SMALL[s.stage] ** 1.6 / 1000) * 1000;
/** Turning an idea into something a factory can make. */
export const devDays = (s: S, catId: string, effort: number, extras: number) => { const c = chief(s, "cto"); return Math.max(5, Math.round(EFFORT[effort].days * TIER[tierOf(catId)].k * (1 + extras * .15) / (1 + (parkLevel(s, "lab") + 1) * .12 + (c ? c.craft * .05 : 0)))); };
export const devCost = (s: S, catId: string, effort: number, extras: number) => Math.round(EFFORT[effort].cost * TIER[tierOf(catId)].k * (1 + extras * .2) * SMALL[s.stage] / 500) * 500;
export const studyCost = (s: S) => [9_000, 18_000, 35_000, 35_000, 35_000][s.stage];
export const redesignCost = (s: S) => [10_000, 22_000, 40_000, 40_000, 40_000][s.stage];

// ---------- money ----------
export function assetValue(s: S): number {
  let v = s.products.reduce((a, p) => a + p.stock * usual(p), 0) * .35;
  for (const b of s.buildings) {
    if (b.kind === "factory") v += FACTORY[b.level].invest * .6;
    else v += PARK[b.kind].levels.slice(0, b.level + 1).reduce((a, l) => a + l.cost, 0) * .5;
  }
  for (const h of s.shops) v += SHOPS[h.format].fitout * .4;
  return v;
}
export const debt = (s: S) => s.loans.reduce((a, l) => a + l.left, 0);
export const recentProfit = (s: S, n = 3) => { const m = s.months.slice(-n); return m.length ? m.reduce((a, x) => a + profitOf(x.books), 0) / m.length : 0; };
export function companyValue(s: S): number {
  const cfo = chief(s, "cfo");
  const brand = s.brands.reduce((a, b) => a + s.cities.reduce((t, c) => t + b.know[c].reduce((x, k, i) => x + k * cityGroup(c, i), 0), 0) * (b.rep / 100) * 4, 0);
  return Math.max(0, s.cash + assetValue(s) - debt(s) + Math.max(0, recentProfit(s)) * 12 * (4 + (cfo ? cfo.craft * .3 : 0)) + brand);
}
export const loanRate = (s: S) => { const cfo = chief(s, "cfo"); const lev = debt(s) / Math.max(1, assetValue(s) + Math.max(0, s.cash)); return clamp(.08 + lev * .06 - (cfo ? cfo.craft * .006 : 0) - (s.perk === "saver" ? .02 : 0), .035, .18); };
export const creditLimit = (s: S) => Math.max(0, Math.round((([40_000, 120_000, 300_000, 300_000, 600_000][s.stage] + assetValue(s) * .55 + Math.max(0, recentProfit(s)) * 8) * (s.perk === "saver" ? 1.5 : 1) - debt(s)) / 10_000) * 10_000);

export interface Running { name: string; amount: number }
/** What leaves the account every month even if nothing is sold. */
export function monthlyCosts(s: S): Running[] {
  const coo = chief(s, "coo"); const k = 1 - (coo ? coo.craft * .025 : 0);
  return [
    { name: "Salaries", amount: s.people.reduce((a, p) => a + p.salary, 0) },
    { name: "Buildings", amount: s.buildings.filter((b) => ready(s, b)).reduce((a, b) => a + (b.kind === "factory" ? FACTORY[b.level].upkeep : b.kind === "hq" && s.stage < 2 ? [800, 2_400][s.stage] : PARK[b.kind].levels[b.level].upkeep), 0) * k + WEB[s.web].upkeep },
    { name: "Shop rent", amount: s.shops.reduce((a, h) => a + (h.free && h.free > s.day ? 0 : lotRent(h.lot)), 0) },
    { name: "Shop staff", amount: s.shops.filter((h) => ready(s, h)).reduce((a, h) => a + SHOPS[h.format].staff, 0) },
    { name: "Campaigns", amount: s.campaigns.reduce((a, c) => a + c.perDay * 30, 0) },
    { name: "Loan interest", amount: s.loans.reduce((a, l) => a + l.left * l.rate / 12, 0) },
    { name: "Club", amount: s.brands.reduce((a, b) => a + (b.club === undefined ? 0 : clubCost(s, b.id, b.club)), 0) },
  ];
}

// ---------- marketing ----------
export interface Push { groups: number[]; medium: string; message: number; city: CityId; brandId: string; productId: string | null; perDay: number }
/** How well the message lands with one group: 0.6 (shrug) to 1.5 (exactly what they wanted to hear). */
export function messageFit(s: S, o: Pick<Push, "message" | "productId" | "brandId">, seg: number): number {
  const p = s.products.find((x) => x.id === o.productId);
  const ind = p ? cat(p.cat).industry : (s.products.find((x) => x.brandId === o.brandId) ? cat(s.products.find((x) => x.brandId === o.brandId)!.cat).industry : s.industry);
  const want = industryOf(ind).prefs[seg][o.message];
  // Claiming what the product does not deliver only half works.
  const honest = p ? clamp(.55 + p.design[o.message] * 1.6, .55, 1) : .9;
  return clamp(.55 + want * 2, .6, 1.5) * honest;
}
/** Awareness each group gains per day from this campaign (before saturation). */
export function pushPerDay(s: S, o: Push): number[] {
  const m = medium(o.medium);
  const st = parkLevel(s, "studio"); const cmo = chief(s, "cmo");
  const power = (st >= 0 ? STUDIO_POWER[st] : 1) * (1 + (cmo ? cmo.craft * .08 : 0)) * (s.perk === "seller" ? 1.3 : 1);
  const pops = SEGS.map((_, g) => cityGroup(o.city, g) * m.aff[g]);
  const all = pops.reduce((a, b) => a + b, 0);
  const aimed = o.groups.reduce((a, g) => a + pops[g], 0) || 1;
  return SEGS.map((_, g) => {
    const share = (o.groups.includes(g) ? m.precise * pops[g] / aimed : 0) + (1 - m.precise) * pops[g] / all;
    return o.perDay * share * power * messageFit(s, o, g) * m.aff[g] / (m.cost * 6.5) / cityGroup(o.city, g);
  });
}
/** Forecast: how many more people of the chosen groups will know us at the end. */
export function forecast(s: S, o: Push, days: number): { people: number; byGroup: number[]; wasted: number } {
  const rate = pushPerDay(s, o);
  const p = s.products.find((x) => x.id === o.productId); const b = s.brands.find((x) => x.id === o.brandId)!;
  const start = (g: number) => (p ? p.know[o.city][g] : b.know[o.city][g]);
  const byGroup = SEGS.map((_, g) => { let k = start(g); const a = k; for (let i = 0; i < days; i++) k += rate[g] * (1 - k) - k * FORGET; return Math.max(0, k - a); });
  const ppl = (g: number) => byGroup[g] * cityGroup(o.city, g);
  const total = SEGS.reduce((a, _, g) => a + ppl(g), 0);
  const people = o.groups.reduce((a, g) => a + ppl(g), 0);
  return { people, byGroup, wasted: total ? 1 - people / total : 0 };
}
export const FORGET = .0022;
export const mediaFor = (groups: number[]) => [...MEDIA].map((m) => ({ m, score: groups.reduce((a, g) => a + m.aff[g], 0) / Math.max(1, groups.length) * m.precise ** .5 / m.cost })).sort((a, b) => b.score - a.score);
/** Where a brand's reputation is heading: what its customers experience, flagships, empty shelves, lent names. */
export function repParts(s: S, b: Brand): { quality: number; flag: number; empty: number; drain: number; blur: number } | null {
  const prods = s.products.filter((p) => p.brandId === b.id && p.active && p.launched !== null); if (!prods.length) return null;
  const w = prods.map((p) => avgWanted(p) * p.price + 1), ws = w.reduce((a, x) => a + x, 0), quality = prods.reduce((a, p, i) => a + p.quality * w[i], 0) / ws;
  const empty = prods.filter((p) => p.days.slice(-7).reduce((a, d) => a + d.lost, 0) > p.days.slice(-7).reduce((a, d) => a + d.u, 0) * .3).length;
  return { quality, empty, blur: blur(b), flag: Math.min(18, s.shops.filter((h) => h.brandId === b.id && h.ready <= s.day && h.format === 2).length * 9), drain: s.licences.filter((x) => x.brandId === b.id).reduce((a, x) => a + x.drain, 0) };
}
export const repGoal = (s: S, b: Brand): number | null => { const x = repParts(s, b); return x && clamp(x.quality * 1.02 + x.flag - x.empty * 6 - x.drain - x.blur, 0, 100); };
/** New packs and signs for another label. */
export const labelCost = (s: S) => Math.round(redesignCost(s) * .3 / 500) * 500;
/** One line on what to do about it. */
export const repHelp = (s: S, b: Brand) => { const x = repParts(s, b); return !x ? "" : x.empty ? "Empty shelves hold it back" : x.drain >= 4 ? "Your lent name wears it down" : x.blur >= 3 ? "It promises too many different things" : x.quality < b.rep ? `Quality ${Math.round(x.quality)} holds it back` : "Better quality helps too"; };
