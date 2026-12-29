// Decision cards. Two or three choices, each with a plain trade-off.
import { cat, city, industryOf, SEGS } from "./data";
import { clamp, pick, rand, say, type EventCard, type S } from "./state";

type Make = (s: S) => EventCard | null;
const live = (s: S) => s.products.filter((p) => p.active && p.launched !== null);
/** What a surprise costs: by stage, but never more than a company that has shrunk can carry. */
const big = (s: S, base: number) => { const sales = s.months.at(-1)?.books.sales ?? 0; return Math.round(Math.max(base * .1, sales * .12, Math.min(base * [.1, .3, 1, 1, 1][s.stage], s.season ? Math.max(sales * .25, s.cash * .15) : Infinity)) / 500) * 500; };
const usd = (n: number) => "$" + n.toLocaleString("en-US");

const MAKERS: Make[] = [
  (s) => { const cost = big(s, 15_000); return { id: "materials", art: "truck", title: "Materials get dearer", text: "Suppliers want 15% more for the next three months.", data: { cost }, options: [
    { label: "Pay more", effect: "Making everything costs 15% more for 90 days", run: "mat_accept" }, { label: "Lock in the old price", effect: `Pay ${usd(cost * 2)} now, nothing changes`, run: "mat_lock" }] }; },
  (s) => { const p = pick(s, live(s)); if (!p) return null; const cost = big(s, 20_000); return { id: "star", art: "star", title: "A star wears it", text: `A famous face was seen with ${p.name}. Their agent calls.`, data: { p: p.id, cost }, options: [
    { label: "Make it official", effect: `Pay ${usd(cost)}. Students and trendsetters notice`, run: "star_pay" }, { label: "Just enjoy it", effect: "A small, free lift", run: "star_free" }] }; },
  (s) => { const p = pick(s, live(s)); if (!p) return null; const cost = big(s, 25_000); return { id: "recall", art: "alert", title: "A bad batch", text: `Some ${p.name} were sold with a fault.`, data: { p: p.id, cost }, options: [
    { label: "Recall it all", effect: `Lose half the stock and ${usd(cost)}. Customers respect it`, run: "recall_yes" }, { label: "Replace only if asked", effect: `Pay ${usd(Math.round(cost / 3))}. Reputation takes a knock`, run: "recall_quiet" }] }; },
  (s) => { const c = pick(s, live(s)); if (!c) return null; const k = cat(c.cat); return { id: "craze", art: "chart", title: `Everybody wants ${k.name.toLowerCase()}`, text: "A craze doubles demand for two months. Whoever makes yours needs help to keep up.", data: { cat: c.cat, cost: big(s, 18_000) }, options: [
    { label: "Run night shifts", effect: `Pay ${usd(big(s, 18_000))}, get 20 days of stock now`, run: "craze_push" }, { label: "Carry on", effect: "Sell what you can", run: "craze_calm" }] }; },
  (s) => { const p = s.people.length ? pick(s, s.people) : null; if (!p) return null; const raise = Math.round(p.salary * .25 / 100) * 100; return { id: "poach", art: "person", title: `${p.name} has another offer`, text: "A rival is trying to hire them away.", data: { p: p.id, raise }, options: [
    { label: "Match it", effect: `Salary goes up ${usd(raise)} a month`, run: "poach_match" }, { label: "Let them go", effect: "The job becomes free", run: "poach_go" }] }; },
  (s) => { if (!s.shops.length) return null; const h = pick(s, s.shops); const cost = big(s, 12_000); return { id: "fair", art: "shop", title: "Street festival", text: `${city(h.lot.split("-")[0] as any).name} closes the streets for a weekend and offers you the main stand.`, data: { c: h.lot.split("-")[0], b: h.brandId, cost }, options: [
    { label: "Take the stand", effect: `Pay ${usd(cost)}. The whole city hears of you`, run: "fair_yes" }, { label: "Not this year", effect: "Nothing happens", run: "none" }] }; },
  (s) => { const p = pick(s, live(s)); if (!p) return null; return { id: "review", art: "star", title: "A tester calls", text: `The biggest consumer magazine wants to test ${p.name} (quality ${Math.round(p.quality)}).`, data: { p: p.id }, options: [
    { label: "Send it in", effect: "Quality above 55 wins fans, below 45 loses them", run: "review_yes" }, { label: "Say no", effect: "Nothing happens", run: "none" }] }; },
];

export function maybeEvent(s: S) {
  if (s.day < s.nextEvent || s.event || !live(s).length) return;
  const e = pick(s, MAKERS)(s);
  s.nextEvent = s.day + 55 + Math.floor(rand(s) * 50);
  if (e) s.event = e;
}
export function resolveEvent(s: S, i: number): string {
  const e = s.event; if (!e) return ""; const run = e.options[i].run; const d = e.data; s.event = null;
  const pay = (n: number) => { s.cash -= n; s.month.books.other += n; };
  const p = s.products.find((x) => x.id === d.p); const b = p && s.brands.find((x) => x.id === p.brandId)!;
  const know = (gs: number[], by: number) => { if (p) for (const c of s.cities) gs.forEach((g) => (p.know[c][g] = clamp(p.know[c][g] + by * (1 - p.know[c][g])))); };
  let out = "";
  switch (run) {
    case "mat_accept": s.costs = { mult: 1.15, until: s.day + 90 }; out = "Costs are up 15% for 90 days."; break;
    case "mat_lock": pay(d.cost * 2); out = "Prices locked."; break;
    case "star_pay": pay(d.cost); know([0, 1, 2], .3); out = "The posters are everywhere."; break;
    case "star_free": know([0, 1], .08); out = "A few people noticed."; break;
    case "recall_yes": pay(d.cost); if (p && b) { p.stock *= .5; b.rep = clamp(b.rep + 3, 0, 100); } out = "Customers say you did the right thing."; break;
    case "recall_quiet": pay(Math.round(d.cost / 3)); if (b) b.rep = clamp(b.rep - 8, 0, 100); out = "The papers wrote about it."; break;
    case "craze_push": pay(d.cost); s.mood = { cat: d.cat, mult: 2, until: s.day + 60 }; s.products.filter((x) => x.active && x.cat === d.cat).forEach((x) => (x.stock += (x.days.slice(-14).reduce((a, y) => a + y.u, 0) / 14) * 20)); out = "The night shift delivers."; break;
    case "craze_calm": s.mood = { cat: d.cat, mult: 2, until: s.day + 60 }; out = "Demand doubles for two months."; break;
    case "poach_match": { const x = s.people.find((y) => y.id === d.p); if (x) x.salary += d.raise; out = "They stay."; break; }
    case "poach_go": s.people = s.people.filter((y) => y.id !== d.p); s.buildings.forEach((x) => { if (x.director === d.p) x.director = null; }); for (const r of Object.keys(s.chiefs) as (keyof typeof s.chiefs)[]) if (s.chiefs[r] === d.p) delete s.chiefs[r]; out = "The desk is empty."; break;
    case "fair_yes": pay(d.cost); { const br = s.brands.find((x) => x.id === d.b); if (br) br.know[d.c as "aurelia"] = br.know[d.c as "aurelia"].map((k) => clamp(k + .14 * (1 - k))); } out = "What a weekend."; break;
    case "review_yes": if (p && b) { const win = p.quality >= 55, lose = p.quality < 45; b.rep = clamp(b.rep + (win ? 6 : lose ? -6 : 1), 0, 100); if (win) know(SEGS.map((_, g) => g), .12); out = win ? "“Best in test.” Fans everywhere." : lose ? "“Disappointing.” Ouch." : "“Perfectly fine.”"; } break;
    default: out = "Business as usual.";
  }
  say(s, "info", `${e.title}: ${out}`);
  void industryOf;
  return out;
}
