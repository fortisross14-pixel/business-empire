// The heart of the game: a product meets its customers. Eight groups react, each with one hidden wish.
import { EXTRAS, FORMATS, INDUSTRIES, SEGS, STYLES, cat, chain, cityGroup, industryOf, shapeFit, type IndustryId, position } from "./data";
import { match, priceRatio, priceScore, rivalPull, seen, targetFit, wantScore } from "./market";
import { faceOf } from "./faces";
import { gapTo, labelOf, meetLabel, proof, strange } from "./labels";
import { addTo, clamp, earn, pick, rand, say, type Brand, type Product, type S, type Verdict } from "./state";

// ---------- wishes ----------
export interface Wish { /** "style:playful", "extra:refill" or "format:2" */ k: string; known: boolean; /** season in which somebody answered it */ met?: number }
/** What a group may wish for: something it does not mind, and nothing that takes years of research. */
const options = (ind: IndustryId, seg: number, not = ""): string[] => [
  ...STYLES.filter((x) => x.id !== "clean" && x.fit[seg] > -.13).map((x) => "style:" + x.id),
  ...EXTRAS[ind].filter((x) => x.know <= 15 && x.fit[seg] > -.13).map((x) => "extra:" + x.id),
  ...[0, 2].filter((i) => FORMATS[i].fit[seg] > -.13).map((i) => "format:" + i),
].filter((k) => k !== not);
export function dealWishes(s: S) { s.wishes = Object.fromEntries(INDUSTRIES.map((i) => [i.id, SEGS.map((_, g): Wish => ({ k: pick(s, options(i.id, g)), known: false }))])) as Record<IndustryId, Wish[]>; }
export const newWish = (s: S, ind: IndustryId, seg: number) => { const w = s.wishes?.[ind]?.[seg]; if (w) s.wishes![ind][seg] = { k: pick(s, options(ind, seg, w.k)), known: false }; };
export function wishName(k: string, ind: IndustryId): string {
  const [a, b] = k.split(":");
  return a === "style" ? `${STYLES.find((x) => x.id === b)!.name.toLowerCase()} look` : a === "extra" ? EXTRAS[ind].find((x) => x.id === b)!.name.toLowerCase() : FORMATS[+b].name[ind].toLowerCase();
}
export const answers = (o: Pick<Product, "style" | "extras" | "format">, k: string) => { const [a, b] = k.split(":"); return a === "style" ? o.style === b : a === "extra" ? o.extras.includes(b) : o.format === +b; };
export const WISH = .5;
/** Extra liking from answered wishes. onlyKnown = what the player can already see. */
export const wishFit = (s: S, o: Pick<Product, "cat" | "style" | "extras" | "format">, onlyKnown = false) => { const l = s.wishes?.[cat(o.cat).industry]; return SEGS.map((_, g) => (l && (!onlyKnown || l[g].known) && answers(o, l[g].k) ? WISH : 0)); };

// ---------- reactions ----------
export type Heart = 0 | 1 | 2 | 3;
export const HEARTS = ["Not for me", "So-so", "I like it", "I love it"];
export interface Reaction { seg: number; score: number; heart: Heart; why: string }
type Shown = Omit<Product, "brandId"> & { brandId: string };
/** The label in one group's words: is it believed, does it fit the brand, do they like what it stands for? */
function labelWhy(p: Shown, b: Brand, i: number, fit: number[]): [number, string][] {
  const l = labelOf(p, b), x = proof(l, p), n = position(l).name, odd = strange(p, gapTo(b, l)), h = Math.min(x.quality, x.price, x.recipe), base = fit[i] + (1 - h) * .5 + odd * .9;
  return [[base, base > 0 ? "My kind of brand" : "Not my kind of brand"], ...(h < 1 ? [[-(1 - h) * .5, `${n}? ${x.quality === h ? "Not at this quality" : x.price === h ? "Not at this price" : "I see nothing of it"}`] as [number, string]] : []), ...(odd ? [[-odd * .9, `${n}, from ${b.name}?`] as [number, string]] : [])];
}
/** What one group says when it sees the product for the first time, and the main reason. */
export function reactions(s: S, p: Shown, b: Brand): Reaction[] {
  const ind = cat(p.cat).industry, I = industryOf(ind), v = seen(s, p as Product, b), wish = s.wishes?.[ind], wf = wishFit(s, p), shape = shapeFit(p), face = faceOf(p.face?.id);
  const rivals = s.rivals.filter((r) => r.industry === ind);
  return SEGS.map((g, i) => {
    const pr = priceScore(priceRatio(p as Product), i), m = Math.exp(wantScore(v, ind, i) + pr);
    const other = rivals.length ? rivals.reduce((a, r) => a + rivalPull(r, i), 0) / rivals.length : .6;
    const score = m / (m + other * 2); const heart: Heart = score > .68 ? 3 : score > .54 ? 2 : score > .38 ? 1 : 0;
    const need = I.prefs[i].indexOf(Math.max(...I.prefs[i])), got = match(p.design, I.prefs[i]);
    const why: [number, string][] = [
      [g.quality * (p.quality - 45) / 32, p.quality >= 45 ? "Well made" : "Feels cheap"],
      [2.3 * (got - .68), got > .68 ? `Just right on ${I.needs[need].toLowerCase()}` : `Not enough ${I.needs[need].toLowerCase()}`],
      [pr, pr > 0 ? "A good price" : "Too expensive"], [g.image * (b.rep - 35) / 75, b.rep >= 35 ? `I trust ${b.name}` : `Who is ${b.name}?`],
      ...labelWhy(p, b, i, v.position as number[]), [targetFit(p.targets, i), p.targets.includes(i) ? "Made for me" : "Made for others"],
      [shape[i], shape[i] > 0 ? "Clever details" : "The style is not for me"], ...(face ? [[face.fit[i], face.fit[i] > 0 ? `${face.name}!` : `Why ${face.name}?`] as [number, string]] : []),
      ...(wf[i] && wish ? [[wf[i] + .6, `Finally: ${wishName(wish[i].k, ind)}!`] as [number, string]] : []),
    ];
    return { seg: i, score, heart, why: why.filter(([n]) => (heart > 1 ? n > 0 : n < 0)).sort((a, z) => Math.abs(z[0]) - Math.abs(a[0]))[0]?.[1] ?? (heart > 1 ? "Nice" : "Seen it before") };
  });
}
/** 0..24, and what that is called. */
export const points = (h: number[]) => h.reduce((a, x) => a + x, 0);
export const VERDICTS: [number, string, string][] = [[15, "A hit", "The city talks about it."], [10, "A good start", "It has found its people."], [6, "A quiet day", "A few people care."], [-1, "A flop", "Almost nobody wants it like this."]];
export const verdictOf = (h: number[]) => VERDICTS.find(([n]) => points(h) >= n)!;

// ---------- launch day ----------
export interface Opening { id: string; name: string; line: string; play?: string }
export const OPENINGS: Opening[] = [
  { id: "quiet", name: "Just open", line: "Put it on the shelf and see" },
  { id: "party", name: "Opening party", line: "Your target groups hear about it. Good if they like it" },
  { id: "samples", name: "Free samples", line: "Every group tries it, and one more tells you a wish", play: "samples" },
  { id: "preorder", name: "Pre-orders", line: "Cash today. A bad launch means refunds and lost trust", play: "preorder" },
  { id: "only", name: "Exclusive", line: "One chain pays and pushes it. The others wait 90 days", play: "only" },
];
/** A new version is no news. It has ways of its own, in the long games. */
export const RENEWALS: Opening[] = [
  { id: "quiet", name: "Just swap it", line: "The new one takes the old one's place" },
  { id: "trade", name: "Old for new", line: "Bring the old one back. Your target groups buy more for 60 days" },
  { id: "bet", name: "Bet on one group", line: "Made for the group you guess, for a year. Wasted if they do not like it" },
  { id: "limited", name: "Limited edition", line: "A quarter more expensive for 60 days, for all who like it. A weak launch costs trust" },
];
export const PUSH_IDEAS: Record<string, number> = { bet: 1, limited: 2 };
const renewal = (s: S, p: Product) => !!s.season && p.launched !== null;
export const openingsFor = (s: S, p: Product) => (renewal(s, p) ? RENEWALS : OPENINGS.filter((o) => !o.play || !!s.season));
/** The push is over, or the next version is here: the price goes back. */
export function endPush(p: Product) { if (p.push?.was !== undefined) p.price = p.push.was; p.push = undefined; }
export const partyCost = (s: S) => [2_500, 12_000, 35_000, 80_000, 150_000][s.stage];
const REACH = [.045, .09, .16, .22, .28];
/** Chains that already sell it and could have it for themselves. */
export const onlyChain = (s: S, p: Product) => s.listings.filter((l) => l.product === p.id && chain(l.chain).kind !== "online").map((l) => chain(l.chain)).sort((a, b) => b.reach - a.reach)[0];
export const openingCost = (s: S, id: string) => (id === "party" || id === "samples" ? partyCost(s) : id === "trade" ? Math.round(partyCost(s) * .3 / 500) * 500 : 0);
export const preorderCash = (s: S) => Math.round(partyCost(s) * 1.6 / 500) * 500;
export const onlyCash = (s: S) => Math.round(partyCost(s) * 1.2 / 500) * 500;
/** Why this opening is not possible, or null. */
export function openingSays(s: S, p: Product, id: string): string | null {
  const o = openingsFor(s, p).find((x) => x.id === id); if (!o) return renewal(s, p) ? "Only for something new" : "Only for a new version"; const need = PUSH_IDEAS[id]; if (need && (s.ideas ?? 0) < need) return `Needs ${need} idea${need > 1 ? "s" : ""}`; if (id === "limited" && p.sale) return "Not during the sale";
  if (o.play && !s.book?.includes(o.play)) return "Learn it in Ideas first";
  const cost = openingCost(s, id); if (cost && cost > s.cash) return "Not enough cash"; if (id === "only" && !onlyChain(s, p)) return "No store chain sells it yet"; return null;
}
const places = (s: S, p: Product) => s.web > 0 || s.listings.some((l) => l.product === p.id) || s.shops.some((h) => h.ready <= s.day && h.products.includes(p.id));
/** Stops the clock when a product is made, on sale somewhere and has not met its customers yet. */
export function checkOpening(s: S) { if (s.opening) return; const p = s.products.find((x) => x.active && x.dev <= 0 && (x.launched === null ? x.stock > 0 : !!x.again) && places(s, x)); if (p) s.opening = p.id; }

const best0 = (r: Reaction[]) => r.reduce((a, x) => (x.score > a.score ? x : a)).seg;
export function openProduct(s: S, how: string, guess: number | null = null): string | null {
  const p = s.products.find((x) => x.id === s.opening); if (!p) { s.opening = null; return "Nothing to launch"; }
  const no = openingSays(s, p, how); if (no) return no; if (how === "bet" && guess === null) return "Choose the group first"; endPush(p);
  const b = s.brands.find((x) => x.id === p.brandId)!, ind = cat(p.cat).industry, list = s.wishes?.[ind], first = p.launched === null;
  const r = reactions(s, p, b), h = r.map((x) => x.heart), pts = points(h), cost = openingCost(s, how);
  if (cost) { s.cash -= cost; s.month.books.marketing += cost; }
  // People who like what they see tell others; the opening decides how many see it.
  const by = REACH[s.stage]; for (const c of s.cities) r.forEach((x) => { const base = [0, .003, .012, .03][x.heart], push = how === "party" && p.targets.includes(x.seg) ? by * [0, .5, 1, 1.35][x.heart] : how === "samples" ? by * [.05, .3, .55, .75][x.heart] : 0; p.know[c][x.seg] = clamp(p.know[c][x.seg] + (base + push) * (1 - p.know[c][x.seg])); });
  if (PUSH_IDEAS[how]) s.ideas! -= PUSH_IDEAS[how];
  if (how === "trade") p.push = { kind: "trade", until: s.day + 60, segs: p.targets.length ? [...p.targets] : [best0(r)] };
  if (how === "bet" && r[guess!].heart > 1) { p.push = { kind: "bet", until: s.day + 360, segs: [guess!] }; for (const c of s.cities) p.know[c][guess!] += .3 * (1 - p.know[c][guess!]); }
  if (how === "limited") { if (pts >= 10) { p.push = { kind: "limited", until: s.day + 60, segs: r.filter((x) => x.heart > 1).map((x) => x.seg), was: p.price }; p.price = Math.round(p.price * 125) / 100; } else b.rep = clamp(b.rep - 4, 0, 100); }
  // A launch people love is talked about: it lifts the brand at once, a flop hurts it. Long games only.
  const fame = !s.season ? 0 : pts >= 15 ? (100 - b.rep) * .06 : pts >= 10 ? (100 - b.rep) * .025 : pts < 6 ? -1.5 : 0; const was = b.rep; b.rep = clamp(b.rep + fame, 0, 100);
  let cash = 0;
  if (how === "preorder") { if (pts >= 10) { cash = preorderCash(s); p.owed = cash / p.price; s.cash += cash; s.month.books.sales += cash; earn(s, p.id, cash, cash); addTo(s.month.byChannel, "Pre-orders", cash); } else b.rep = clamp(b.rep - 6, 0, 100); }
  if (how === "only") { const c = onlyChain(s, p)!; cash = onlyCash(s); s.cash += cash; s.month.books.licences += cash; earn(s, p.id, cash, cash); p.only = { chain: c.id, until: s.day + 90 }; }
  // What we learn: every answered wish, and one or two new ones, target groups first.
  const answered = list ? r.filter((x) => answers(p, list[x.seg].k)) : []; const news = answered.filter((x) => list![x.seg].met === undefined);
  answered.forEach((x) => { list![x.seg].known = true; list![x.seg].met ??= s.season?.n ?? 0; });
  const heard: number[] = []; if (list) for (let i = 0; i < (how === "samples" ? 2 : 1); i++) { const open = SEGS.map((_, g) => g).filter((g) => !list[g].known); const near = open.filter((g) => p.targets.includes(g)); const pool = near.length ? near : open; if (pool.length) { const g = pick(s, pool); list[g].known = true; heard.push(g); } }
  const best = r.reduce((a, x) => (x.score > a.score ? x : a)).seg, right = guess === null ? null : guess === best || r[guess].score > r[best].score - .015;
  // Ideas come from new products, and from new versions that answer a wish nobody had answered.
  const ideas = s.ideas !== undefined && (first || news.length > 0) ? (right ? 1 : 0) + (pts >= 15 ? 1 : 0) : 0; if (ideas) s.ideas! += ideas;
  const v: Verdict = { day: s.day, hearts: h, why: r.map((x) => x.why), order: r.slice().sort((a, z) => a.score - z.score).map((x) => x.seg), best, guess, right, ideas, heard, how, cash, ...(s.season ? { rep: Math.round((b.rep - was) * 10) / 10 } : {}) };
  p.verdict = v; p.again = undefined; if (first) { p.launched = s.day; meetLabel(p, b); } s.opening = null; if (s.season) s.season.top = Math.max(s.season.top ?? 0, h.filter((x) => x >= 2).length);
  say(s, pts >= 10 ? "good" : "info", `${p.name}: ${verdictOf(h)[1].toLowerCase()}. ${h.filter((x) => x >= 2).length} of 8 groups like it.`);
  void rand; void cityGroup; return null;
}
