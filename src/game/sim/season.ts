// A season is ninety days: a plan chosen at the board meeting, rivals with dates, a report and a reward.
import { RIVALS, SEGS, SUPPLIERS, cat, chain, city, cityGroup, position, usualPrice, type CityId } from "./data";
import { listingFee } from "./actions";
import { faces } from "./faces";
import { STAGES } from "./growth";
import { dealWishes, newWish, partyCost, wishName } from "./launch";
import { funnel, knows, shares } from "./market";
import { chief, repGoal, repHelp } from "./rules";
import { clamp, earn, makePerson, nid, pick, profitOf, rand, say, type Product, type Rival, type S } from "./state";
import { newcomer } from "./newcomer";

export const SEASON = 90;
export interface Plan { kind: string; text: string; why: string; goal: number; best: number; from: number; unit: "$" | "%" | ""; ref?: string; ref2?: string; seg?: number; /** what the last season brought, for goals in dollars */ base?: number; bold?: boolean; done?: boolean }
export interface Season { n: number; start: number; plan: Plan | null; offers: Plan[]; gifts: string[]; kept: boolean[]; /** most groups that liked one launch */ top?: number; /** an answered rival has already given its idea */ ready?: boolean; /** what people talk about */ street?: string; /** stars of the last year */ stars?: number; cash: number; value?: number }
export interface Move { id: string; rival: string; kind: "copy" | "shelf" | "ads" | "price"; day: number; state: "coming" | "done" | "stopped"; product?: string; version?: number; chain?: string; city?: CityId; seg?: number; /** day it was announced */ born?: number }

/** Turns a new company into a long game with seasons. */
export function setup(s: S, contacts: string[] = [], run = `r${s.seed >>> 0}`): S {
  s.ideas = 1; s.book = []; s.moves = []; s.faces = []; s.shut = []; s.contacts = contacts; s.run = run; s.goals = []; s.opening = null; s.board = null; dealWishes(s);
  if (contacts.includes("inventor")) for (const c of Object.keys(s.knowhow)) if (cat(c).industry === s.industry) s.knowhow[c] = Math.max(s.knowhow[c], 25);
  if (contacts.includes("friend")) { const l = s.wishes![s.industry]; for (let i = 0; i < 3; i++) { const o = l.filter((w) => !w.known); pick(s, o).known = true; } }
  if (contacts.includes("spy")) s.book.push("tear"); if (contacts.includes("agent")) s.book.push("names"); if (contacts.includes("captain") && !s.brands.length) s.cities = ["norhaven"];
  s.season = { n: Math.floor(s.day / SEASON), start: Math.floor(s.day / 30) * 30, plan: null, offers: [], gifts: [], kept: [], cash: s.cash };
  const sold = s.products.some((p) => p.launched !== null);
  if (sold) s.season.plan = makePlans(s)[0] ?? null; else s.season.plan = { kind: "first", text: "Sell your first product", why: "Everything starts with the first customer", goal: s.mode === "angel" ? 10_000 : 2_000, best: 0, from: 0, unit: "$" };
  offerFaces(s); return s;
}
const offerFaces = (s: S) => { const all = faces(); const used = new Set(s.products.map((p) => p.face?.id)); const out: string[] = []; for (let i = 0; i < 40 && out.length < Math.min(5, all.length); i++) { const f = pick(s, all).id; if (!used.has(f) && !out.includes(f)) out.push(f); } s.faces = out; };

// ---------- plans ----------
const live = (s: S) => s.products.filter((p) => p.active && p.launched !== null);
const nice = (n: number) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1); return Math.round(n / p) * p; };
const seasonSales = (s: S) => s.months.filter((m) => m.m >= Math.floor(s.season!.start / 30)).reduce((a, m) => a + m.books.sales, 0) + s.month.books.sales;
const bestProfit = (s: S) => Math.max(0, ...s.months.filter((m) => m.m >= Math.floor(s.season!.start / 30)).map((m) => profitOf(m.books)));
export function planNow(s: S, p: Plan): number {
  const x = s.products.find((q) => q.id === p.ref);
  switch (p.kind) {
    case "first": case "sales": return seasonSales(s); case "profit": return bestProfit(s); case "hit": return s.season!.top ?? 0; case "share": return (x?.active ? x.share[p.ref2 as CityId] ?? 0 : 0) * 100;
    case "group": return x?.active ? knows(s, x, p.ref2 as CityId, p.seg!) * 100 : 0; case "rep": return s.brands.find((b) => b.id === p.ref)?.rep ?? 0; case "places": return placesOf(s);
  } return 0;
}
const placesOf = (s: S) => s.listings.length + s.shops.length + (s.web ? 1 : 0);
/** All plans that make sense now; three of them, of different kinds, reach the table. */
export function makePlans(s: S): Plan[] {
  const out: Plan[] = [], l = live(s); const add = (p: Omit<Plan, "best" | "from"> & { from?: number }) => out.push({ best: 0, from: p.from ?? 0, ...p });
  const last = s.months.slice(-3), sales = last.reduce((a, m) => a + m.books.sales, 0), earned = last.map((m) => profitOf(m.books)), profit = last.length ? Math.max(0, (Math.max(...earned) + earned.reduce((a, x) => a + x, 0) / last.length) / 2) : 0; // between the best and the usual month
  const liked = s.products.filter((p) => p.verdict).sort((a, b) => b.verdict!.day - a.verdict!.day).slice(0, 4).map((p) => p.verdict!.hearts.filter((h) => h > 1).length), mean = liked.length ? liked.reduce((a, n) => a + n, 0) / liked.length : 2.6, likes = Math.max(3, Math.min(6, Math.round(mean + .4)));
  add({ kind: "hit", text: `Launch something ${likes} groups like`, why: liked.length ? `Your last ones: ${Math.round(mean * 10) / 10} on average. Known wishes help` : "Known wishes help", goal: likes, unit: "" });
  if (sales > 500) add({ kind: "sales", text: "", why: "Better shelves, better known, better priced", goal: nice(Math.max(4_000, sales * [1.7, 1.45, 1.2, 1.12, 1.08][s.stage])), unit: "$", from: 0, base: sales });
  if (profit > 2_000) add({ kind: "profit", text: "", why: `About $${nice(Math.max(0, earned.reduce((a, x) => a + x, 0) / Math.max(1, last.length))).toLocaleString("en-US")} a month lately. Costs count too`, goal: nice(profit * [1.5, 1.4, 1.35, 1.3, 1.25][s.stage]), unit: "$", base: profit });
  const best = l.flatMap((p) => s.cities.map((c) => ({ p, c, v: (p.share[c] ?? 0) * 100 }))).sort((a, b) => b.v - a.v)[0];
  if (best && best.v > .3 && best.v < 45) { const goal = Math.round((best.v + clamp(best.v * .12, [2, 1, .5, .5, .5][s.stage], 2)) * 2) / 2; add({ kind: "share", text: `Win ${goal}% of ${cat(best.p.cat).name.toLowerCase()} in ${city(best.c).name}`, why: `${best.p.name} has ${best.v.toFixed(1)}% today`, goal, unit: "%", ref: best.p.id, ref2: best.c, from: best.v }); }
  if (l.length) { const p = pick(s, l), c = pick(s, s.cities); const g = SEGS.map((_, i) => ({ i, k: knows(s, p, c, i), f: funnel(s, p, c, i) })).filter((x) => x.k < .6).sort((a, b) => b.f.want * b.f.price - a.f.want * a.f.price)[0]; if (g) { const goal = Math.round(Math.min(80, g.k * 100 + [14, 18, 22, 24, 24][s.stage])); add({ kind: "group", text: `${goal}% of ${SEGS[g.i].name.toLowerCase()} in ${city(c).name} know ${p.name}`, why: `They would like it. ${Math.round(g.k * 100)}% know it`, goal, unit: "%", ref: p.id, ref2: c, seg: g.i, from: g.k * 100 }); } }
  const b = s.brands.map((x) => x).sort((x, y) => y.rep - x.rep)[0]; /* where it drifts by itself in a season; the plan asks for more than that, and a launch people love brings it */ const drift = b ? ((repGoal(s, b) ?? 0) - b.rep) * .42 : 0; if (b && s.stage > 0 && b.rep < 82 && l.length && drift > -2) { const goal = Math.round(b.rep + Math.max(1, drift + 1)); add({ kind: "rep", text: `Lift ${b.name} to reputation ${goal}`, why: `${Math.round(b.rep)} today. A launch people love lifts it. ${repHelp(s, b)}`, goal, unit: "", ref: b.id, from: b.rep }); }
  if (l.length) { const n = placesOf(s), goal = n + (s.stage < 1 ? 1 : 2); if (n < 14) add({ kind: "places", text: `Be on sale in ${goal} places`, why: `Chains, shops and web shop. ${n} today`, goal, unit: "", from: n }); }
  for (const p of out) if (!p.text) p.text = `${p.kind === "sales" ? "Sell" : "Earn"} $${p.goal.toLocaleString("en-US")} in ${p.kind === "sales" ? "one season" : "one month"}`;
  const three: Plan[] = []; while (three.length < 3 && out.length) three.push(out.splice(Math.floor(rand(s) * out.length), 1)[0]); return three;
}
/** The same plan, aimed higher: three ideas instead of two, and nothing for a near miss. */
export const bolder = (p: Plan): Plan => { const goal = p.kind === "hit" ? p.goal + 1 : p.kind === "places" ? p.goal + 1 : p.kind === "rep" ? p.goal + 2 : p.kind === "share" || p.kind === "group" ? Math.round((p.goal + (p.goal - p.from) * (p.kind === "share" ? 1 : .35)) * 2) / 2 : nice(p.base ? p.base + (p.goal - p.base) * (p.kind === "profit" ? 2.2 : 1.6) : p.goal * 1.25); return { ...p, bold: true, goal, text: p.kind === "hit" ? `Launch something ${goal} groups like` : p.text.replace(p.kind === "sales" || p.kind === "profit" ? p.goal.toLocaleString("en-US") : String(p.goal), p.kind === "sales" || p.kind === "profit" ? goal.toLocaleString("en-US") : String(goal)) }; };
export const planIdeas = (p: Plan) => (p.bold ? 3 : 2);
function watchPlan(s: S) { const p = s.season?.plan; if (!p || p.done) return; p.best = Math.max(p.best, planNow(s, p)); if (p.best >= p.goal - .001) { p.done = true; s.ideas! += planIdeas(p); say(s, "good", `Plan kept: ${p.text}. ${planIdeas(p)} ideas for you.`); } }

/** Missed, but at least two thirds of the way there: there was something to learn. */
export const nearMiss = (p: Plan | null) => !!p && !p.done && !p.bold && p.goal > p.from && (p.best - p.from) / (p.goal - p.from) >= 2 / 3;

// ---------- rewards ----------
export interface Gift { id: string; name: string; line: (s: S) => string; ok?: (s: S) => boolean; icon: string }
const salesOf3 = (s: S) => s.months.slice(-3).reduce((a, m) => a + m.books.sales, 0);
const grant = (s: S) => Math.round(Math.max(partyCost(s) * 1.5, salesOf3(s) * .06) / 500) * 500;
export const GIFTS: Gift[] = [
  { id: "grant", name: "Business prize", line: (s) => `$${grant(s).toLocaleString("en-US")} in cash`, icon: "coin" },
  { id: "press", name: "A magazine story", line: (s) => `Every group hears about ${s.brands[0].name}`, icon: "marketing" },
  { id: "secret", name: "Two wishes", line: () => "Two groups tell you what they are waiting for", ok: (s) => Object.values(s.wishes!).some((l) => l.some((w) => !w.known)), icon: "tag" },
  { id: "talent", name: "A rare talent", line: () => "An outstanding factory director applies", ok: (s) => s.stage >= 2, icon: "person" },
  { id: "teacher", name: "A visiting teacher", line: (s) => `15 know-how in ${cat(bestCat(s)).name.toLowerCase()}`, ok: (s) => live(s).length > 0, icon: "lab" },
  { id: "bank", name: "The banker's lunch", line: () => "Every loan costs a fifth less interest", ok: (s) => s.loans.length > 0, icon: "finance" },
  { id: "calm", name: "A quiet word", line: () => "One rival drops its next plan", ok: (s) => s.stage > 0, icon: "deals" },
];
const bestCat = (s: S) => live(s).sort((a, b) => b.revenue - a.revenue)[0]?.cat ?? s.products[0]?.cat ?? "cookies";
const dealGifts = (s: S) => { const l = GIFTS.filter((g) => g.ok?.(s) ?? true).map((g) => g.id), out: string[] = []; while (out.length < 3 && l.length) out.push(l.splice(Math.floor(rand(s) * l.length), 1)[0]); return out; };
export function takeGift(s: S, id: string): string | null {
  if (s.board !== "report" || !s.season!.gifts.includes(id)) return "Not on the table";
  switch (id) {
    case "grant": { const n = grant(s); s.cash += n; s.month.books.borrowed += n; break; } case "press": for (const c of s.cities) s.brands[0].know[c] = s.brands[0].know[c].map((k) => k + .12 * (1 - k)); break;
    case "secret": for (let i = 0; i < 2; i++) { const mine = s.wishes![s.industry].filter((w) => !w.known), all = mine.length ? mine : Object.values(s.wishes!).flat().filter((w) => !w.known); if (all.length) pick(s, all).known = true; } break;
    case "talent": { const p = makePerson(s, "factory", 2); p.craft = 5; p.drive = Math.max(3.5, p.drive); s.candidates.unshift(p); break; } case "teacher": { const c = bestCat(s); s.knowhow[c] = Math.min(100, s.knowhow[c] + 15); break; }
    case "bank": s.loans.forEach((l) => (l.rate *= .8)); break; case "calm": s.season!.offers = []; s.season!.gifts = ["calm"]; break;
  }
  if (id !== "calm") s.season!.gifts = []; startBoard(s); return null;
}

// ---------- the meeting ----------
/** The last day of a season: count, reward, and at the end of a year the stars. */
function endSeason(s: S) {
  const z = s.season!; watchPlan(s); const ok = !!z.plan?.done; z.kept.push(ok); if (z.kept.length > 40) z.kept.shift(); if (!ok && nearMiss(z.plan)) s.ideas! += 1;
  z.stars = undefined; if ((z.n + 1) % 4 === 0) { const y = z.kept.slice(-4).filter(Boolean).length; z.stars = y >= 4 ? 3 : y === 3 ? 2 : y >= 1 ? 1 : 0; }
  z.gifts = ok ? dealGifts(s) : []; s.board = "report";
}
/** After the report: news from the street, what rivals prepare, three plans. */
export function startBoard(s: S) {
  const calm = s.season!.gifts[0] === "calm"; const z = s.season!; z.gifts = []; z.street = moveOn(s); offerFaces(s); if (s.newcomer !== undefined && z.n + 1 >= s.newcomer) { s.newcomer = undefined; newcomer(s); } planMoves(s, calm); z.offers = makePlans(s); s.board = "plan";
}
export function choosePlan(s: S, i: number, bold: boolean): string | null {
  const z = s.season!; if (s.board !== "plan" || !z.offers[i]) return "Not on the table"; const p = z.offers[i];
  s.season = { n: Math.floor(s.day / SEASON), start: s.day, plan: bold ? bolder(p) : p, offers: [], gifts: [], kept: z.kept, cash: s.cash, street: z.street }; if (s.season.n <= z.n) s.season.n = z.n + 1; s.board = null; return null;
}
/** One group a season has had enough of its old wish. Answered wishes go first. */
function moveOn(s: S): string | undefined {
  const inds = [...new Set(live(s).map((p) => cat(p.cat).industry))]; if (!inds.length) return; const ind = pick(s, inds), l = s.wishes![ind], n = s.season!.n;
  const old = SEGS.map((_, g) => g).filter((g) => l[g].met !== undefined && n - l[g].met! >= 1); if (!old.length) return; const g = pick(s, old), was = wishName(l[g].k, ind); newWish(s, ind, g); return `${SEGS[g].name} have seen enough “${was}”. They want something new.`;
}

// ---------- what rivals prepare ----------
export const MOVE_NAME = { copy: "Copy", shelf: "Shelf war", ads: "Ad attack", price: "Price war" } as const;
export const payShelf = (s: S, m: Move) => Math.round((5_000 + listingFee(s, m.chain!) * 1.2) * [1, 1, 1.5, 3, 5][s.stage] / 500) * 500;
export function moveText(s: S, m: Move): { title: string; answer: string } {
  const r = s.rivals.find((x) => x.id === m.rival)?.name ?? "A rival", p = s.products.find((x) => x.id === m.product);
  if (m.kind === "copy") return { title: `${r} copies ${p?.name}`, answer: "Bring out a new version first" };
  if (m.kind === "shelf") return { title: `${r} wants your shelf at ${chain(m.chain!).name}, ${city(m.city!).name}`, answer: "Pay the chain, or get a shelf deal" };
  if (m.kind === "ads") return { title: `${r} goes after your ${SEGS[m.seg!].name.toLowerCase()} in ${city(m.city!).name}`, answer: m.born === undefined ? "Have a campaign for them running that day" : "Start a new campaign for them alone, still running that day" };
  return { title: `${r} starts a price war on ${cat(p!.cat).name.toLowerCase()}`, answer: "Go under the usual price, or sit it out" };
}
function planMoves(s: S, calm: boolean) {
  s.moves = (s.moves ?? []).filter((m) => m.state === "coming"); const l = live(s); if (!l.length || !s.stage) return;
  const n = [0, 1, rand(s) < .5 ? 1 : 2, 2, 3][s.stage] - s.moves.length - (calm ? 1 : 0); const kinds: Move["kind"][] = ["copy", "shelf", "ads", "price"];
  for (let i = 0; i < n && kinds.length; i++) {
    const kind = kinds.splice(Math.floor(rand(s) * kinds.length), 1)[0], top = l.slice().sort((a, b) => sales30(b) - sales30(a))[Math.floor(rand(s) * Math.min(2, l.length))]; const rs = s.rivals.filter((r) => r.industry === cat(top.cat).industry && !s.moves!.some((m) => m.rival === r.id)); if (!rs.length) continue;
    const m: Move = { id: nid(s, "m"), rival: pick(s, rs).id, kind, day: s.day + 35 + Math.floor(rand(s) * 45), born: s.day, state: "coming", product: top.id, version: top.version };
    if (kind === "shelf") { const li = s.listings.filter((x) => x.product === top.id && chain(x.chain).kind !== "online" && !x.safe).sort((a, b) => chain(b.chain).reach - chain(a.chain).reach)[0]; if (!li) { i--; continue; } m.chain = li.chain; m.city = li.city; }
    if (kind === "ads") { m.city = pick(s, s.cities); m.seg = SEGS.map((_, g) => { const f = funnel(s, top, m.city!, g); return [f.share * cityGroup(m.city!, g), g]; }).sort((a, b) => b[0] - a[0])[0][1]; }
    s.moves!.push(m);
  }
}
const sales30 = (p: Product) => p.days.slice(-30).reduce((a, d) => a + d.u, 0) * p.price;
export function payMove(s: S, id: string): string | null { const m = s.moves!.find((x) => x.id === id); if (!m || m.kind !== "shelf") return "Too late"; const c = payShelf(s, m); if (s.cash < c) return "Not enough cash"; s.cash -= c; s.month.books.fees += c; earn(s, m.product!, 0, -c); stop(s, m, `${chain(m.chain!).name} stays with you`); return null; }
function stop(s: S, m: Move, why: string) { m.state = "stopped"; const z = s.season; const pays = !z?.ready; if (z) z.ready = true; if (pays) s.ideas! += 1; say(s, "good", `${why}. You were ready${pays ? ": 1 idea" : ""}.`); }
/** Moves that are already answered are settled at once, so the player sees that it worked. */
function runMoves(s: S) {
  for (const m of s.moves ?? []) {
    if (m.state !== "coming") continue; const r = s.rivals.find((x) => x.id === m.rival), p = s.products.find((x) => x.id === m.product); if (!r || !p?.active) { m.state = "done"; continue; }
    if (m.kind === "copy" && p.version > m.version! && !p.again) { stop(s, m, `${r.name} would only copy the old ${p.name}`); continue; }
    const li = m.kind === "shelf" ? s.listings.find((x) => x.chain === m.chain && x.product === m.product && x.city === m.city) : undefined; if (m.kind === "shelf" && li?.safe) { stop(s, m, `${r.name} cannot buy your shelf`); continue; }
    if (s.day < m.day) continue;
    if (m.kind === "copy") { r.design = [...p.design]; r.quality = clamp(Math.max(r.quality, p.quality - 4), 0, 88); p.copied = true; r.mood = `Copied ${p.name}`; say(s, "bad", `${r.name} sells a copy of ${p.name}. A new version sets you apart.`); }
    if (m.kind === "shelf" && li) { s.listings = s.listings.filter((x) => x !== li); s.shut!.push({ chain: m.chain!, product: m.product!, until: s.day + 90 }); r.know = Math.min(.92, r.know + .03); r.mood = "Took a shelf"; say(s, "bad", `${chain(m.chain!).name} in ${city(m.city!).name} drops ${p.name} for ${r.name}. Ask again in 90 days.`); }
    if (m.kind === "ads") { if (s.campaigns.some((c) => c.city === m.city && c.groups.includes(m.seg!) && (m.born === undefined || (c.groups.length === 1 && (c.begun ?? -1) >= m.born)))) { stop(s, m, `Your campaign holds the ${SEGS[m.seg!].name.toLowerCase()}`); continue; } for (const x of live(s)) if (cat(x.cat).industry === r.industry) x.know[m.city!][m.seg!] *= .7; r.know = Math.min(.92, r.know + .06); r.mood = "Advertising hard"; say(s, "bad", `${r.name} wins over ${SEGS[m.seg!].name.toLowerCase()} in ${city(m.city!).name}.`); }
    if (m.kind === "price") { if (p.price / usualPrice(p.cat, p.format) <= .92) { stop(s, m, `${r.name} sees your price and gives up`); continue; } r.price *= .8; r.war = s.day + 75; r.mood = "Price war"; say(s, "bad", `${r.name} cuts prices for 75 days.`); }
    m.state = "done";
  }
  for (const r of s.rivals) if (r.war !== undefined && s.day >= r.war) { r.price /= .8; r.war = undefined; r.mood = "Steady"; }
}
export const moveDue = (s: S) => (s.moves ?? []).filter((m) => m.state === "coming").sort((a, b) => a.day - b.day);

/** Once a day, after the business of the day. */
export function seasonDay(s: S) {
  if (!s.season) return; runMoves(s); watchPlan(s); if (s.shut?.length) s.shut = s.shut.filter((x) => x.until > s.day);
  if (s.day - s.season.start >= SEASON && !s.board) endSeason(s);
}

// ---------- the end of a company ----------
export const partStars = (s: S) => [0, 0, 2, 4, 6][s.stage];
export function handOver(s: S): string | null { const n = partStars(s); if (!n || !s.season) return `Possible from stage “${STAGES[2].name}”`; s.gone = n; s.over = true; return null; }
/** Stars this company has earned, by key, for the address book. */
export const runStars = (s: S): Record<string, number> => (!s.run || !s.season ? {} : { ...(s.season.stars ? { [`${s.run}:y${Math.floor(s.season.n / 4)}`]: s.season.stars } : {}), ...(s.gone ? { [`${s.run}:end`]: s.gone } : {}) });
void RIVALS; void SUPPLIERS; void shares; void position; void chief; export type { Rival };
