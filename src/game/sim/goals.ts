// Milestones. They also teach: the first six are the opening of the game.
import { cat } from "./data";
import { profitOf, say, type S } from "./state";
import { companyValue } from "./rules";

export interface Goal { id: string; chapter: number; name: string; line: string; reward: number; done: (s: S) => boolean }
export const CHAPTERS = ["Opening day", "Local name", "Household name", "Empire"];
const lastProfit = (s: S) => { const m = s.months.at(-1); return m ? profitOf(m.books) : 0; };
const topShare = (s: S) => Math.max(0, ...s.products.filter((p) => p.active).flatMap((p) => Object.values(p.share) as number[]));
export const GOALS: Goal[] = [
  { id: "brand", chapter: 0, name: "Name your brand", line: "Give it a color and a promise", reward: 0, done: (s) => s.brands.length > 0 },
  { id: "product", chapter: 0, name: "Design a product", line: "Decide who it is for", reward: 0, done: (s) => s.products.length > 0 },
  { id: "place", chapter: 0, name: "Put it on sale", line: "Rent a shop or ask a store chain", reward: 20_000, done: (s) => s.shops.some((h) => h.products.length) || s.listings.length > 0 || (s.web > 0 && s.products.length > 0) },
  { id: "campaign", chapter: 0, name: "Tell people", line: "Run a campaign for your target groups", reward: 20_000, done: (s) => s.campaigns.length > 0 || s.brands.some((b) => Object.values(b.know).some((k) => k.some((x) => x > .3))) },
  { id: "black", chapter: 1, name: "In the black", line: "Finish a month with a profit", reward: 50_000, done: (s) => lastProfit(s) > 0 },
  { id: "share10", chapter: 1, name: "One in ten", line: "Win 10% of a category in one city", reward: 60_000, done: (s) => topShare(s) >= .1 },
  { id: "factory", chapter: 1, name: "Your own factory", line: "Click a free plot in your park", reward: 0, done: (s) => s.buildings.some((b) => b.kind === "factory") },
  { id: "director", chapter: 1, name: "Hire its director", line: "Better directors make better products", reward: 0, done: (s) => s.buildings.some((b) => b.director) },
  { id: "deal", chapter: 1, name: "Working for others", line: "Make goods for another brand, or lend your name", reward: 40_000, done: (s) => s.deals.length + s.licences.length > 0 },
  { id: "three", chapter: 1, name: "A real range", line: "Sell three products", reward: 60_000, done: (s) => s.products.filter((p) => p.active && p.launched !== null).length >= 3 },
  { id: "flagship", chapter: 2, name: "Flagship", line: "Open a flagship store", reward: 120_000, done: (s) => s.shops.some((h) => h.format === 2 && h.ready <= s.day) },
  { id: "city2", chapter: 2, name: "On the road", line: "Do business in a second city", reward: 120_000, done: (s) => s.cities.length > 1 && Object.keys(s.month.byCity).length > 1 },
  { id: "m250", chapter: 2, name: "Serious money", line: "Make $250,000 profit in a month", reward: 150_000, done: (s) => lastProfit(s) >= 250_000 },
  { id: "rep70", chapter: 2, name: "Respected", line: "Reach reputation 70", reward: 150_000, done: (s) => s.brands.some((b) => b.rep >= 70) },
  { id: "industries", chapter: 3, name: "Conglomerate", line: "Sell in three industries", reward: 300_000, done: (s) => new Set(s.products.filter((p) => p.active && p.launched !== null).map((p) => cat(p.cat).industry)).size >= 3 },
  { id: "cities3", chapter: 3, name: "Everywhere", line: "Sell in all three cities", reward: 300_000, done: (s) => Object.keys(s.month.byCity).length >= 3 },
  { id: "value50", chapter: 3, name: "Fifty million", line: "Be worth $50 million", reward: 500_000, done: (s) => companyValue(s) >= 50_000_000 },
  { id: "value200", chapter: 3, name: "Empire", line: "Be worth $200 million", reward: 0, done: (s) => companyValue(s) >= 200_000_000 },
];
export const rewardOf = (s: S, g: Goal) => Math.round(g.reward * [.25, .5, 1, 1, 1][s.stage] / 1000) * 1000;
export function checkGoals(s: S) {
  for (const g of GOALS) if (!s.goals.includes(g.id) && g.done(s)) {
    s.goals.push(g.id);
    const r = rewardOf(s, g); if (r) { s.cash += r; s.month.books.borrowed += r; }
    if (g.chapter) say(s, "good", `Goal reached: ${g.name}${r ? ` · bonus $${r.toLocaleString("en-US")}` : ""}`);
  }
}
