// The one place that decides who buys what. Every sale goes through four questions,
// and the interface shows the same four numbers: know it → find it → want it → afford it.
import { DISTRICT_KIND, FORMATS, shapeFit, usualPrice, SEGS, SEG_POP, SHOPS, WEB, WEB_DELIVERY, cat, city, chain, industryOf, parseLot, position, type CityId, WAREHOUSE_FREIGHT } from "./data";
import { faceOf } from "./faces";
import { gapTo, labelOf, stand, strange } from "./labels";
import { finds, goodsFit, seasonAt, split, wave } from "./goods";
import { wishFit } from "./launch";
import { clamp, type Brand, type Product, type Rival, type S } from "./state";

/** 0..1: how much of what this group wants the recipe delivers. */
export const match = (design: number[], wants: number[]) => design.reduce((a, d, i) => a + Math.min(d, wants[i]), 0);
export const targetFit = (targets: number[], seg: number) => !targets.length ? 0 : targets.includes(seg) ? [.38, .24, .16][targets.length - 1] ?? .1 : -.12;

export function wantScore(o: { design: number[]; quality: number; rep: number; /** a rival's label, or what our brand and label do to each group */ position: string | number[]; targets: number[]; fresh: number; fit?: number[]; club?: number }, industry: Parameters<typeof industryOf>[0], seg: number): number {
  const g = SEGS[seg];
  return g.quality * (o.quality - 45) / 32 + 2.3 * (match(o.design, industryOf(industry).prefs[seg]) - .68) + g.image * (o.rep - 35) / 75 + (typeof o.position === "string" ? position(o.position).fit : o.position)[seg] + targetFit(o.targets, seg) + (o.fit?.[seg] ?? 0) - (o.club === seg ? 0 : (1 - o.fresh) * (industry === "fashion" ? 1.2 : .7));
}
/** What a new version's own opening adds, for the groups it speaks to. */
export const PUSH = { trade: .5, bet: .6, limited: .45 } as const;
const pushed = (s: S, p: Product, g: number) => (p.push && p.push.until > s.day && p.push.segs.includes(g) ? PUSH[p.push.kind] : 0);
export const standOf = (p: Product, b: Brand) => stand(b, labelOf(p, b), p, strange(p, gapTo(b, labelOf(p, b))));
/** One of our products as shoppers see it. */
export const seen = (s: S, p: Product, b: Brand) => { const w = wishFit(s, p), f = faceOf(p.face?.id)?.fit, own = goodsFit(s, p); return { design: p.design, quality: p.quality, rep: b.rep, position: standOf(p, b), targets: p.targets, fresh: p.fresh, fit: shapeFit(p).map((x, i) => x + (p.copied ? w[i] * .4 : w[i]) + (f?.[i] ?? 0) + (own?.[i] ?? 0) + pushed(s, p, i)), club: b.club }; };
/** Price next to what this size usually costs. */
export const priceRatio = (p: Pick<Product, "price" | "cat" | "format">) => p.price / usualPrice(p.cat, p.format);
export const priceScore = (ratio: number, seg: number) => -1.45 * SEGS[seg].price * Math.log(clamp(ratio, .3, 4));

export interface Way { key: string; kind: "shop" | "chain" | "web"; a: number; cut: number; shop?: string }
/** Every way a shopper of this group living in this district can get the product, with its strength. */
export function ways(s: S, p: Product, c: CityId, d: number, seg: number, now = s.day): Way[] {
  const out: Way[] = [];
  const g = SEGS[seg];
  for (const sh of s.shops) {
    if (sh.ready > now || !sh.products.includes(p.id)) continue;
    const l = parseLot(sh.lot);
    if (l.city !== c) continue;
    const f = SHOPS[sh.format];
    const near = l.district === d ? f.pull : f.reach * DISTRICT_KIND[city(c).districts[l.district].kind].traffic;
    out.push({ key: "shop:" + sh.id, kind: "shop", a: clamp(near * (.45 + g.shop.own * .6), 0, .95), cut: 0, shop: sh.id });
  }
  for (const li of s.listings) {
    if (li.product !== p.id || li.city !== c) continue;
    const only = p.only && p.only.until > now ? p.only.chain : null; if (only && only !== li.chain) continue;
    const ch = chain(li.chain);
    const near = ch.kind === "online" ? 1 : ch.districts.includes(d) ? 1.12 : .8;
    out.push({ key: "chain:" + ch.id, kind: "chain", a: clamp(ch.reach * near * g.shop[ch.kind] * (only ? 1.3 : 1) * (li.safe ? 1.12 : 1), 0, .98), cut: ch.cut });
  }
  if (s.web > 0) out.push({ key: "web", kind: "web", a: WEB[s.web].reach * g.shop.online, cut: WEB_DELIVERY });
  return out;
}
export const reachOf = (w: Way[]) => 1 - w.reduce((a, x) => a * (1 - x.a), 1);
export const knows = (s: S, p: Product, c: CityId, seg: number) => {
  const b = s.brands.find((x) => x.id === p.brandId)!;
  return 1 - (1 - p.know[c][seg]) * (1 - .6 * b.know[c][seg]);
};

const OUTSIDE = 1.15;
export function rivalPull(r: Rival, seg: number): number {
  const k = clamp(r.know + position(r.position).fit[seg] * .25, .1, .95);
  return k * .62 * Math.exp(wantScore({ design: r.design, quality: r.quality, rep: 30 + r.quality * .35, position: r.position, targets: [], fresh: .85 }, r.industry, seg) + priceScore(r.price, seg));
}
/** Units one group in one district buys per day in a category, whoever sells them. */
export function appetite(s: S, catId: string, c: CityId, d: number, seg: number, /** leave this week's ups and downs out */ calm = false): number {
  const k = cat(catId);
  const season = seasonAt(s, catId, s.day, calm) * (calm ? 1 : wave(s, catId, s.day));
  const mood = s.mood.cat === catId && s.mood.until > s.day ? s.mood.mult : 1;
  return SEG_POP[c][d][seg] * k.spend * SEGS[seg].spend * k.aff[seg] * season * mood / k.price / 30;
}

export interface Funnel { know: number; find: number; want: number; price: number; weak: "know" | "find" | "want" | "price"; share: number }
/** The four questions for one product, city and group, each 0..1 (0.5 on want and price = level with the usual rival). */
export function funnel(s: S, p: Product, c: CityId, seg: number): Funnel {
  const b = s.brands.find((x) => x.id === p.brandId)!;
  const k = cat(p.cat);
  const know = knows(s, p, c, seg);
  let find = 0, pop = 0;
  SEG_POP[c].forEach((dd, d) => { find += reachOf(ways(s, p, c, d, seg)) * dd[seg]; pop += dd[seg]; });
  find /= pop;
  const w = wantScore(seen(s, p, b), k.industry, seg);
  const pr = priceScore(priceRatio(p), seg);
  const want = 1 / (1 + Math.exp(-1.6 * w)), price = 1 / (1 + Math.exp(-2.2 * pr));
  const rel = { know: know / .75, find: find / .65, want: want / .62, price: price / .5 };
  const weak = (Object.keys(rel) as (keyof typeof rel)[]).reduce((a, x) => (rel[x] < rel[a] ? x : a), "know");
  const mine = know * find * Math.exp(w + pr);
  const others = s.rivals.filter((r) => r.industry === k.industry).reduce((a, r) => a + rivalPull(r, seg), 0);
  const x = split(s, [p], c, seg), won = mine / (mine + others + OUTSIDE);
  return { know, find, want, price, weak, share: x ? x.reg[0] * finds(find) + x.open[0] * won : won };
}

export const freightRate = (s: S, c: CityId) => {
  const wh = s.buildings.find((b) => b.kind === "warehouse" && b.ready <= s.day);
  const coo = s.people.find((x) => x.id === s.chiefs.coo);
  return city(c).freight * (wh ? WAREHOUSE_FREIGHT[wh.level] : 1) * (1 - (coo ? coo.craft * .05 : 0));
};

export interface Sale { p: Product; city: CityId; units: number; /** skincare: part of each group that chose it today, and the pieces regulars take */ won?: number[]; loyal?: number; ways: Record<string, { units: number; cut: number; kind: Way["kind"]; shop?: string }> }
/** What the whole market would buy from us today, before stock runs out. Also refreshes shares. */
export function dayDemand(s: S): Sale[] {
  const live = s.products.filter((p) => p.active && p.launched !== null);
  const sales: Sale[] = [];
  for (const c of s.cities) {
    const cats = new Set([...live.map((p) => p.cat)]);
    for (const catId of cats) {
      const k = cat(catId);
      const mine = live.filter((p) => p.cat === catId);
      const rows: Sale[] = mine.map((p) => ({ p, city: c, units: 0, ways: {} }));
      const rivals = s.rivals.filter((r) => r.industry === k.industry);
      const rp = rivals.map((r) => SEGS.map((_, g) => rivalPull(r, g)));
      const fixed = mine.map((p) => {
        const b = s.brands.find((x) => x.id === p.brandId)!;
        return SEGS.map((_, g) => knows(s, p, c, g) * Math.exp(wantScore(seen(s, p, b), k.industry, g) + priceScore(priceRatio(p), g)));
      });
      let all = 0; const parts = SEGS.map((_, g) => split(s, mine, c, g)), eats = SEGS.map(() => 0); if (parts[0]) rows.forEach((r) => { r.won = SEGS.map(() => 0); r.loyal = 0; });
      for (let d = 0; d < 6; d++) for (let g = 0; g < SEGS.length; g++) {
        const eat = appetite(s, catId, c, d, g), x = parts[g]; eats[g] += eat;
        const w = mine.map((p) => ways(s, p, c, d, g));
        const pull = w.map((x, i) => (x.length ? reachOf(x) * fixed[i][g] : 0));
        const other = rp.reduce((a, x) => a + x[g], 0);
        const sum = pull.reduce((a, b) => a + b, 0) + other + OUTSIDE;
        all += eat;
        mine.forEach((_, i) => {
          if (!pull[i]) return;
          let u = eat * pull[i] / sum;
          if (x) { const r = eat * x.reg[i] * finds(reachOf(w[i])); u *= x.open[i]; rows[i].won![g] += u; rows[i].loyal! += r; u += r; }
          rows[i].units += u;
          const aSum = w[i].reduce((a, x) => a + x.a, 0);
          for (const q of w[i]) { const e = (rows[i].ways[q.key] ??= { units: 0, cut: q.cut, kind: q.kind, shop: q.shop }); e.units += u * q.a / aSum; }
        });
      }
      // Shares count money's worth of regular sizes; the till counts packs, so small sizes sell more of them.
      rows.forEach((r) => { r.won?.forEach((x, g) => (r.won![g] = eats[g] ? x / eats[g] : 0)); if (r.loyal) r.loyal /= r.units || 1; r.p.share[c] = all ? r.units / all : 0; const n = 1 / FORMATS[r.p.format].price; r.units *= n; for (const w of Object.values(r.ways)) w.units *= n; });
      sales.push(...rows);
    }
  }
  return sales;
}
/** Size of a category in one city, $ per month at usual prices. */
export function marketSize(s: S, catId: string, c: CityId): number {
  let u = 0;
  for (let d = 0; d < 6; d++) for (let g = 0; g < SEGS.length; g++) u += appetite(s, catId, c, d, g, true);
  return u * 30 * cat(catId).price;
}
/** Everybody's share of a category in a city right now, including makers without a name. */
export function shares(s: S, catId: string, c: CityId): { id: string; name: string; color: string; share: number; mine: boolean }[] {
  const k = cat(catId);
  const tot = new Map<string, { name: string; color: string; v: number; mine: boolean }>();
  let all = 0;
  const mine = s.products.filter((p) => p.active && p.launched !== null && p.cat === catId);
  for (let g = 0; g < SEGS.length; g++) for (let d = 0; d < 6; d++) {
    const eat = appetite(s, catId, c, d, g), x = split(s, mine, c, g), found: number[] = [];
    const own = mine.map((p) => {
      const b = s.brands.find((x) => x.id === p.brandId)!;
      const r = reachOf(ways(s, p, c, d, g)); found.push(finds(r));
      return r ? r * knows(s, p, c, g) * Math.exp(wantScore(seen(s, p, b), k.industry, g) + priceScore(priceRatio(p), g)) : 0;
    });
    const rv = s.rivals.filter((r) => r.industry === k.industry).map((r) => [r, rivalPull(r, g)] as const);
    const others = rv.reduce((a, b) => a + b[1], 0) + OUTSIDE, sum = own.reduce((a, b) => a + b, 0) + others; const got = own.map((v, i) => (x ? x.reg[i] * found[i] + x.open[i] * v / sum : v / sum)), rest = (1 - got.reduce((a, v) => a + v, 0)) / others;
    all += eat;
    const add = (id: string, name: string, color: string, v: number, m: boolean) => { const e = tot.get(id) ?? { name, color, v: 0, mine: m }; e.v += v; tot.set(id, e); };
    mine.forEach((p, i) => { const b = s.brands.find((x) => x.id === p.brandId)!; add(p.id, p.name.startsWith(b.name) ? p.name : `${b.name} ${p.name}`, b.color, eat * got[i], true); });
    rv.forEach(([r, v]) => add(r.id, r.name, r.color, eat * v * rest, false));
    add("none", "No-name goods", "#b9c2c4", eat * OUTSIDE * rest, false);
  }
  return [...tot].map(([id, e]) => ({ id, name: e.name, color: e.color, share: e.v / all, mine: e.mine })).sort((a, b) => b.share - a.share);
}
