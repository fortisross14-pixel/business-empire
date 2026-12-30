// Quality, price and label: the three have to tell the same story. A label promises something, so the
// product must be good enough and priced to match. And people judge it by the brand first: most of what a
// label does comes from what the whole brand stands for, which only changes slowly.
import { POSITIONS, SEGS, cat, extrasOf, industryOf, position, usualPrice, type IndustryId } from "./data";
import { clamp, say, type Brand, type Product, type S } from "./state";

export interface Demand { quality: number; /** price next to the usual one: fully believed from / up to here, not at all beyond the second number */ from?: [number, number]; upTo?: [number, number]; /** what has to be in the recipe */ recipe?: "care" | "loud" }
export const DEMANDS: Record<string, Demand> = {
  value: { quality: 0, upTo: [1, 1.3] },
  everyday: { quality: 25, upTo: [1.3, 1.8] },
  young: { quality: 25, recipe: "loud" },
  care: { quality: 35, recipe: "care" },
  premium: { quality: 50, from: [.95, .7] },
  luxury: { quality: 68, from: [1.25, .9] },
};
/** The needs of an industry (by number) that make "natural" or "bold" true, and how much of the recipe they must be. */
const RECIPE: Record<"care" | "loud", Record<IndustryId, number[]>> = {
  care: { beauty: [1, 3], toys: [1, 2], food: [1], fashion: [1, 2], tech: [3] },
  loud: { beauty: [2], toys: [0, 3], food: [3], fashion: [0], tech: [1] },
};
const GREEN = ["vegan", "noscent", "refill", "tested", "wood", "wash", "lesssugar", "local", "organic", "recycled", "sizes"], BOLD = ["shimmer", "cards", "lights", "app", "film", "spicy", "logo", "limited", "colors", "ai"];
/** How far apart two labels are in people's heads: 0 the same, 1 the opposite. */
const ORDER = ["value", "everyday", "young", "care", "premium", "luxury"];
const FAR = [[0, .25, .35, .7, .8, 1], [.25, 0, .3, .3, .4, .75], [.35, .3, 0, .4, .4, .6], [.7, .3, .4, 0, .3, .5], [.8, .4, .4, .3, 0, .3], [1, .75, .6, .5, .3, 0]];
export const apart = (a: string, b: string) => FAR[ORDER.indexOf(a)][ORDER.indexOf(b)];
/** Up to here a label still feels like the same brand. */
export const NEAR = .35;

export type Image = Record<string, number>;
/** What the brand stands for in people's heads, in parts of 1. */
export const imageOf = (b: Brand): Image => b.image ?? { [b.position]: 1 };
export const gapTo = (b: Brand, label: string) => Object.entries(imageOf(b)).reduce((a, [k, v]) => a + v * apart(k, label), 0);
/** Days until people accept a label that does not fit the brand. */
export const acceptDays = (gap: number) => (gap <= NEAR ? 0 : Math.round((30 + gap * 150) / 5) * 5);
export const labelOf = (p: { label?: string }, b: Brand) => p.label ?? b.position;
/** Poor work cannot carry a big word. */
export const carries = (label: string, quality: number) => Math.round(quality) >= DEMANDS[label].quality;
export const labelSays = (label: string, quality: number): string | null => (carries(label, quality) ? null : `${position(label).name} needs quality ${DEMANDS[label].quality}, this has ${Math.round(quality)}`);
/** The brand's own label, or the nearest one the quality allows. */
export const usualLabel = (b: Brand, quality: number) => POSITIONS.map((p) => p.id).filter((id) => carries(id, quality)).sort((x, y) => apart(b.position, x) - apart(b.position, y))[0];

export interface Goods { cat: string; format: number; quality: number; price: number; design: number[]; style: string; extras: string[] }
const slope = (x: number, full: number, none: number) => clamp((x - none) / (full - none));
/** What the recipe has of it, and what it needs. */
function recipe(kind: "care" | "loud", o: Goods) {
  const ind = cat(o.cat).industry, needs = RECIPE[kind][ind], has = needs.reduce((a, i) => a + o.design[i], 0) + (o.style === (kind === "care" ? "natural" : "playful") ? .15 : 0) + extrasOf(o.extras, ind).filter((x) => (kind === "care" ? GREEN : BOLD).includes(x.id)).length * .1;
  return { has, want: needs.length > 1 ? .4 : .25, words: needs.map((i) => industryOf(ind).needs[i].toLowerCase()).join(" or ") };
}
export interface Proof { quality: number; price: number; recipe: number }
/** 0..1 for each part: does the product keep what its label promises? */
export function proof(label: string, o: Goods): Proof {
  const d = DEMANDS[label], r = o.price / usualPrice(o.cat, o.format), x = d.recipe && recipe(d.recipe, o);
  return { quality: carries(label, o.quality) ? 1 : clamp(1 - (d.quality - o.quality) / 15), price: d.from ? slope(r, ...d.from) : d.upTo ? slope(r, ...d.upTo) : 1, recipe: x ? clamp(x.has / x.want) : 1 };
}
const held = (x: Proof) => Math.min(x.quality, x.price, x.recipe);

/** The part of the clash people still feel: all of it on the first day, nothing once they are used to it. */
export const strange = (p: { launched: number | null; clash?: Product["clash"] }, gap: number) => (p.launched === null ? (gap > NEAR ? gap : 0) : p.clash ? p.clash.gap * p.clash.left / p.clash.all : 0);
export const BRAND_PART = .6;
/** What brand and label together do to each group, on the scale of the four questions. */
export function stand(b: Brand, label: string, o: Goods, odd: number): number[] {
  const img = Object.entries(imageOf(b)), h = held(proof(label, o)), own = position(label).fit;
  return SEGS.map((_, g) => BRAND_PART * img.reduce((a, [k, v]) => a + v * position(k).fit[g], 0) + (1 - BRAND_PART) * own[g] * h - (1 - h) * .5 - odd * .9);
}

export interface Check { part: "quality" | "price" | "label"; ok: boolean; line: string }
const usd = (n: number) => `$${n < 100 ? n.toFixed(2) : Math.round(n)}`;
/** The three parts of the story, each with one line the player can act on. */
export function story(b: Brand, label: string, o: Goods, p?: { launched: number | null; clash?: Product["clash"] }): Check[] {
  const d = DEMANDS[label], name = position(label).name, x = proof(label, o), u = usualPrice(o.cat, o.format), r = d.recipe && recipe(d.recipe, o), gap = gapTo(b, label), odd = strange(p ?? { launched: null }, gap) > 0;
  return [
    { part: "quality", ok: x.quality === 1, line: x.quality < 1 ? `${name} needs ${d.quality}` : d.quality > 30 ? `Good enough for ${name}` : `${name} asks for little` },
    { part: "price", ok: x.price === 1, line: x.price < 1 ? (d.from ? `Too cheap for ${name}. From ${usd(d.from[0] * u)}` : `Too expensive for ${name}. Up to ${usd(d.upTo![0] * u)}`) : `Fits ${name}` },
    { part: "label", ok: x.recipe === 1 && !odd, line: x.recipe < 1 ? `Nobody believes it. Needs more ${r!.words}` : odd ? `Not what ${b.name} stands for. People need ${p?.launched != null && p.clash ? `${p.clash.left} more` : `about ${acceptDays(gap)}`} days` : `Fits ${b.name}` },
  ];
}

/** How many different things a brand promises at once: 0 = one clear thing. */
export const mixed = (b: Brand) => { const l = Object.entries(imageOf(b)); return l.reduce((a, [k, v]) => a + l.reduce((c, [m, w]) => c + v * w * apart(k, m), 0), 0); };
/** Reputation lost to a brand that promises too many things. */
export const blur = (b: Brand) => Math.max(0, mixed(b) - .05) * 25;
/** Where the image is heading: one voice for each product on sale, and one for what the brand was. */
export function headed(s: S, b: Brand): Image {
  const l = s.products.filter((p) => p.active && p.launched !== null && p.brandId === b.id).map((p) => labelOf(p, b)), out: Image = {};
  for (const k of [b.position, ...l]) out[k] = (out[k] ?? 0) + 1 / (l.length + 1); return out;
}
export const top = (i: Image) => Object.entries(i).sort((a, b) => b[1] - a[1])[0][0];
/** A label that is new for this brand starts to be strange today. */
export function meetLabel(p: Product, b: Brand) { const gap = gapTo(b, labelOf(p, b)), all = acceptDays(gap); p.clash = all ? { gap, left: all, all } : undefined; }
/** One day: images drift, people get used to things. A campaign for the product halves the wait. */
export function labelDay(s: S) {
  for (const b of s.brands) {
    const to = headed(s, b); if (!b.image && Object.keys(to).length === 1) continue; const img = { ...imageOf(b) };
    for (const k of new Set([...Object.keys(img), ...Object.keys(to)])) { const v = (img[k] ?? 0) + ((to[k] ?? 0) - (img[k] ?? 0)) * .01; if (v < .002 && !to[k]) delete img[k]; else img[k] = v; }
    const sum = Object.values(img).reduce((a, x) => a + x, 0); for (const k in img) img[k] /= sum; b.image = img;
    const now = top(img); if (now !== b.position && img[now] > .5) { for (const p of s.products) if (p.brandId === b.id) p.label ??= b.position; b.position = now; say(s, "info", `People now see ${b.name} as “${position(now).name}”.`); }
  }
  for (const p of s.products) if (p.active && p.clash && p.launched !== null) { p.clash.left -= s.campaigns.some((c) => c.productId === p.id) ? 2 : 1; if (p.clash.left <= 0) { p.clash = undefined; say(s, "good", `People have got used to ${p.name} as “${position(p.label ?? "everyday").name}”.`); } }
}
