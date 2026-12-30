import { ANGELS, type AngelSeed } from "./starts";
import { CATEGORIES, CITIES, FIRST, LAST, RIVALS, SEGS, TRAITS, WOMEN, type BrandMark, type ChiefRole, type CityId, type IndustryId, type ParkKind, type Role, position } from "./data";

export const VERSION = 2;
export const DAYS = 30;

import type { Wish } from "./launch";
import type { Move, Season } from "./season";

export interface Verdict { day: number; hearts: number[]; why: string[]; /** groups, worst first */ order: number[]; best: number; guess: number | null; right: boolean | null; ideas: number; heard: number[]; how: string; cash: number; /** what it did to the brand's reputation */ rep?: number }
export interface Person { id: string; name: string; look: number; role: Role; craft: number; drive: number; trait: string; salary: number; xp: number }
export interface Brand { id: string; name: string; color: string; /** old saves have none, see secondFor */ second?: string; mark: BrandMark; position: string; /** what people think it stands for, in parts of 1; missing = only its position */ image?: Record<string, number>; rep: number; know: Record<CityId, number[]>; born: number; /** the group in its club */ club?: number; /** skincare: part of each group that was let down and stays away */ away?: Partial<Record<CityId, number[]>> }
export type MadeBy = { kind: "factory"; line: string } | { kind: "supplier"; id: string } | null;
export interface Product {
  id: string; brandId: string; cat: string; name: string; design: number[]; material: number; price: number; targets: number[];
  /** size, look, specials and how carefully it was developed */
  format: number; style: string; extras: string[]; effort: number;
  /** what the pack promises (see labels.ts), old saves have none and use the brand's */ label?: string; /** the label does not fit the brand yet: how far off, and how long people need */ clash?: { gap: number; left: number; all: number };
  /** which of the five versions, see MODELS */
  model?: number;
  /** days of development left (0 = finished) and in total */
  dev: number; devAll: number;
  made: MadeBy; stock: number; unitCost: number; quality: number; know: Record<CityId, number[]>;
  version: number; fresh: number; born: number; launched: number | null; cover: number; active: boolean;
  sold: number; revenue: number; profit: number;
  /** last 60 days: units sold and units people wanted but could not get */
  days: { u: number; lost: number }[];
  /** last quarter of a second look: share of the category by city, smoothed */
  share: Partial<Record<CityId, number>>;
  /** what the customers said on launch day; again = a new version waits for its own launch */
  verdict?: Verdict; again?: boolean;
  /** goods already paid for by pre-orders */ owed?: number; /** one chain only */ only?: { chain: string; until: number };
  /** a famous name on it */ face?: { id: string; until: number }; /** a flash sale, and the price before it */ sale?: { until: number; was: number }; lastSale?: number;
  /** how the last new version came out, while it still works: "trade", "bet" on one group or a "limited" edition with its old price */ push?: { kind: "trade" | "bet" | "limited"; until: number; segs: number[]; was?: number };
  /** why the last delivery was smaller than it should be */ short?: "room" | "cash" | "maker";
  // One rule for each type of goods, see goods.ts.
  /** food: what is in stock by age, oldest first */ boxes?: { n: number; age: number }[]; /** food: days to the next delivery */ next?: number; /** food: pieces thrown away, last 30 days */ gone?: number[];
  /** toys: the stock chosen for a Christmas */ gift?: { year: number; k: number }; /** toys: how the last one went */ xmas?: { sold: number; lost: number; left: number };
  /** fashion: the collection it belongs to, and whether it follows the fashion */ coll?: number; bold?: boolean;
  /** skincare: part of each group that buys nothing else */ regs?: Partial<Record<CityId, number[]>>; /** skincare: part of its sales that regulars buy */ loyal?: number;
  /** electronics: choice in WARRANTY, faults still to come, dollars of repairs in the last 30 days */ warranty?: number; due?: number; fixed?: number[];
  /** a rival sells the same idea */ copied?: boolean; /** came with a bought rival, and so did its workshop */ works?: boolean;
}
export interface Line { id: string; job: { kind: "product"; id: string } | { kind: "deal"; id: string } | null }
export interface Building { id: string; plot: number; kind: ParkKind; level: number; name: string; ready: number; director: string | null; lines: Line[]; made: number }
export interface Shop { id: string; lot: string; brandId: string; format: number; products: string[]; ready: number; takings: number; profit: number; month: number; last: number; lastProfit: number; /** no rent until */ free?: number }
export interface Listing { chain: string; product: string; city: CityId; since: number; /** nobody can push us out */ safe?: boolean }
export interface Campaign { id: string; name: string; city: CityId; brandId: string; productId: string | null; groups: number[]; medium: string; message: number; perDay: number; daysLeft: number; days: number; spent: number; won: number; /** day it was started */ begun?: number }
export interface Deal { id: string; client: string; color: string; cat: string; perDay: number; price: number; minQuality: number; days: number; daysLeft: number; expires: number; made: number; missed: number; earned: number }
export interface Licence { id: string; partner: string; item: string; brandId: string; perMonth: number; drain: number; daysLeft: number; days: number; expires: number; earned: number }
export interface Loan { id: string; amount: number; left: number; rate: number; /** owed to somebody else than the bank */ to?: string }
export interface Rival { id: string; name: string; industry: IndustryId; color: string; position: string; quality: number; price: number; design: number[]; know: number; mood: string; /** price war until */ war?: number; /** we took one apart */ open?: boolean }
export interface Books {
  sales: number; cogs: number; fees: number; freight: number; rent: number; shopStaff: number; salaries: number; upkeep: number; marketing: number; research: number; interest: number; tax: number; deals: number; licences: number; other: number;
  invested: number; borrowed: number;
  /** money put into goods in storage: paid now, a cost only when they are sold */
  stock: number; units: number;
  /** goods that went off or were sold off below cost, and repairs. Old saves have none */ waste?: number; repairs?: number;
}
export interface Month { m: number; books: Books; cash: number; value: number; byProduct: Record<string, number>; byCity: Record<string, number>; byChannel: Record<string, number>; profitByProduct: Record<string, number> }
export interface News { day: number; tone: "good" | "bad" | "info"; text: string }
export interface EventCard { id: string; title: string; text: string; art: string; options: { label: string; effect: string; run: string }[]; data: Record<string, any> }
export interface Project { cat: string; left: number; total: number }

export type Mode = "founder" | "angel" | "case" | "free";
export interface Backer { id: string; name: string; look: number; round: number; due: number; done: boolean }
export interface S {
  v: number; rev: number; seed: number; rng: number; nid: number;
  company: string; color: string; industry: IndustryId; level: "easy" | "normal" | "hard";
  day: number; cash: number; sold: number; // sold = share of the company sold to investors, 0..0.49
  brands: Brand[]; products: Product[]; buildings: Building[]; shops: Shop[]; listings: Listing[]; web: number;
  cities: CityId[]; campaigns: Campaign[]; deals: Deal[]; offers: Deal[]; licences: Licence[]; licenceOffers: Licence[];
  people: Person[]; candidates: Person[]; chiefs: Partial<Record<ChiefRole, string>>; loans: Loan[];
  rivals: Rival[]; rivalShops: { lot: string; rival: string }[]; knowhow: Record<string, number>; projects: Project[]; studies: string[];
  mood: { cat: string | null; mult: number; until: number }; costs: { mult: number; until: number };
  /** The day book, today last: revenue and margin by product, "*" is making for others and lending our name. */ daily?: Record<string, [number, number]>[];
  month: Month; months: Month[]; news: News[]; event: EventCard | null; nextEvent: number; goals: string[];
  mode: Mode; stage: number; /** a stage just reached, until the player has seen the card */ grew: number; /** sales of months no longer kept */ earlier: number; perk: string; angel: Backer | null;
  caseId: string; /** the step of the lesson in this case; none when missing or below zero */ lesson?: number; /** stars won in a business case, 0 while it runs */ won: number; lost: boolean;
  broke: number; over: boolean; bailout: boolean; plots: number;
  // The loops of the long games (docs/GAME_LOOPS.md). Missing in business cases.
  /** product waiting for its launch day: stops the clock */ opening?: string | null;
  ideas?: number; book?: string[]; wishes?: Record<IndustryId, Wish[]>;
  season?: Season; board?: "report" | "plan" | null; moves?: Move[]; faces?: string[]; shut?: { chain: string; product: string; until: number }[];
  contacts?: string[]; /** key for the stars this company earns */ run?: string; newcomer?: number; bought?: number; /** handed over: the stars it was worth */ gone?: number;
}

// ---------- helpers ----------
export function rand(s: S): number {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let r = Math.imul(s.rng ^ (s.rng >>> 15), s.rng | 1);
  r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T,>(s: S, a: readonly T[]): T => a[Math.floor(rand(s) * a.length)];
export const nid = (s: S, p: string) => `${p}${++s.nid}`;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const zeroKnow = (): Record<CityId, number[]> => Object.fromEntries(CITIES.map((c) => [c.id, SEGS.map(() => 0)])) as Record<CityId, number[]>;
export const emptyBooks = (): Books => ({ sales: 0, cogs: 0, fees: 0, freight: 0, rent: 0, shopStaff: 0, salaries: 0, upkeep: 0, marketing: 0, research: 0, interest: 0, tax: 0, deals: 0, licences: 0, other: 0, invested: 0, borrowed: 0, stock: 0, units: 0 });
export const emptyMonth = (m: number): Month => ({ m, books: emptyBooks(), cash: 0, value: 0, byProduct: {}, byCity: {}, byChannel: {}, profitByProduct: {} });
export const addTo = (o: Record<string, number>, k: string, v: number) => { o[k] = (o[k] ?? 0) + v; };
/** Money a product (or "*") brings in: what customers paid, and what is left after the goods, the stores' share and freight. */
export function earn(s: S, id: string, revenue: number, margin: number) { const all = (s.daily ??= []); if (!all.length) all.push({}); const d = (all.at(-1)![id] ??= [0, 0]); d[0] += revenue; d[1] += margin; if (id !== "*") { addTo(s.month.byProduct, id, revenue); addTo(s.month.profitByProduct, id, margin); } }
/** 27 weeks of days are kept, in whole dollars. */
export function newPage(s: S) { const all = (s.daily ??= []), last = all.at(-1); if (last) for (const k in last) last[k] = [Math.round(last[k][0]), Math.round(last[k][1])]; all.push({}); if (all.length > 189) all.shift(); }
export const profitOf = (b: Books) => b.sales + b.deals + b.licences - b.cogs - b.fees - b.freight - b.rent - b.shopStaff - b.salaries - b.upkeep - b.marketing - b.research - b.interest - b.tax - b.other - (b.waste ?? 0) - (b.repairs ?? 0);
export const say = (s: S, tone: News["tone"], text: string) => { s.news.unshift({ day: s.day, tone, text }); if (s.news.length > 80) s.news.length = 80; };

/** Which portrait a person gets: by job, by name, by number. The counts are those of the picture sheets. */
export const isWoman = (name: string) => WOMEN.has(name.split(" ")[0]);
export const facesFor = (role: Role, woman: boolean) => (role === "factory" ? 10 : role === "cto" ? 4 : 5);
const faceNo = (p: Person) => `${p.role}${isWoman(p.name)}${p.look % facesFor(p.role, isWoman(p.name))}`;
export function makePerson(s: S, role: Role, bonus = 0): Person {
  const star = () => clamp(Math.round((1 + rand(s) * 2.4 + (rand(s) < .25 ? 1.3 : 0) + bonus) * 2) / 2, 1, 5);
  const craft = star(), drive = role === "factory" ? star() : craft;
  const trait = rand(s) < (role === "factory" ? .45 : .2) ? pick(s, role === "factory" ? Object.keys(TRAITS) : ["mentor", "loyal"]) : "";
  const avg = (craft + drive) / 2;
  const salary = Math.round((2_600 + avg ** 2 * 780) * (trait === "loyal" ? .8 : 1) * (.92 + rand(s) * .16) / 100) * 100;
  const p: Person = { id: nid(s, "h"), name: `${pick(s, FIRST)} ${pick(s, LAST)}`, look: Math.floor(rand(s) * 1e6), role, craft, drive, trait, salary, xp: 0 };
  // No two people with the same face, as long as there are enough portraits.
  for (let i = 0; i < 10 && [...s.people, ...s.candidates].some((x) => faceNo(x) === faceNo(p)); i++) p.look++;
  return p;
}
export function refreshCandidates(s: S) {
  const fame = Math.max(0, ...s.brands.map((b) => b.rep)) / 100;
  s.candidates = [];
  for (let i = 0; i < 4; i++) s.candidates.push(makePerson(s, "factory", fame * .9 + (i === 0 ? .4 : 0)));
  for (const r of ["cmo", "coo", "cfo", "cto"] as const) for (let i = 0; i < 2; i++) s.candidates.push(makePerson(s, r, fame * .9));
}

export const START_CASH = { easy: 2_800_000, normal: 1_800_000, hard: 1_150_000 };
export const FOUNDER_CASH = { easy: 90_000, normal: 60_000, hard: 42_000 };
export const ANGEL_CASH = { easy: 1.35, normal: 1, hard: .75 };
/** who = the founder's talent, or the angel who pays. */
export function newGame(company: string, color: string, industry: IndustryId, level: S["level"], seed = (Math.random() * 2 ** 31) | 0, mode: Mode = "free", who = ""): S {
  const angel: AngelSeed | undefined = mode === "angel" ? ANGELS.find((a) => a.id === who) ?? ANGELS[0] : undefined;
  const s: S = {
    v: VERSION, rev: 0, seed, rng: seed >>> 0, nid: 0, company, color, industry, level, day: 0, cash: START_CASH[level], sold: 0,
    brands: [], products: [], shops: [], listings: [], web: 0, cities: ["aurelia"], campaigns: [], deals: [], offers: [], licences: [], licenceOffers: [],
    buildings: [{ id: "hq", plot: 0, kind: "hq", level: 0, name: "Headquarters", ready: 0, director: null, lines: [], made: 0 }],
    people: [], candidates: [], chiefs: {}, loans: [],
    rivals: RIVALS.map((r) => ({ ...r, design: [...r.design], mood: "Steady" })), rivalShops: [],
    knowhow: Object.fromEntries(CATEGORIES.map((c) => [c.id, 0])), projects: [], studies: [],
    mood: { cat: null, mult: 1, until: 0 }, costs: { mult: 1, until: 0 },
    month: emptyMonth(0), months: [], news: [], event: null, nextEvent: 100, goals: [], mode, stage: mode === "founder" ? 0 : mode === "angel" ? 2 : 3, grew: 0, earlier: 0, perk: mode === "founder" ? who : angel?.id ?? "", angel: null, caseId: "", won: 0, lost: false, broke: 0, over: false, bailout: false, plots: 6,
  };
  refreshCandidates(s);
  // Rivals already trade in some of the best spots.
  for (const c of CITIES) for (const [i, r] of RIVALS.entries()) {
    if ((i + c.seed) % 2) continue;
    const pos = position(r.position);
    const d = pos.id === "luxury" || pos.id === "premium" ? c.districts.findIndex((x) => x.kind === "uptown") : pos.id === "value" ? c.districts.findIndex((x) => x.kind === "harbour" || x.kind === "market") : i % 6;
    for (const k of [2, 0, 3, 1]) { const lot = `${c.id}-${d}-${k}`; if (!s.rivalShops.some((x) => x.lot === lot) && s.rivalShops.filter((x) => x.lot.startsWith(`${c.id}-${d}-`)).length < 2) { s.rivalShops.push({ lot, rival: r.id }); break; } }
  }
  if (mode === "founder") { s.cash = FOUNDER_CASH[level]; s.nextEvent = 160; if (who === "maker") for (const c of CATEGORIES) if (c.industry === industry) s.knowhow[c.id] = 20; }
  if (angel) {
    s.cash = Math.round(angel.cash * ANGEL_CASH[level] / 10_000) * 10_000; s.sold = angel.share; s.angel = { id: angel.id, name: angel.name, look: angel.look, round: 0, due: 360, done: false };
    if (angel.id === "engineer") { const p = makePerson(s, "factory"); p.craft = 3; p.drive = 3; p.trait = ""; p.salary = 9_000; s.people.push(p); s.buildings.push({ id: nid(s, "k"), plot: 1, kind: "factory", level: 0, name: "Factory 1", ready: 0, director: p.id, made: 0, lines: [{ id: nid(s, "l"), job: null }] }); }
  }
  s.month.cash = s.cash;
  say(s, "info", `${company} is open for business. First: give your brand a name.`);
  return s;
}
