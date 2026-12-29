// When a rival has been bought, somebody new sees the gap and aims at the customers you serve worst.
import { POSITIONS, SEGS, cat, industryOf, type IndustryId } from "./data";
import { funnel } from "./market";
import { pick, say, type S } from "./state";
export const NEWCOMERS = ["Hello Otto", "Paper Moon", "Kite & Co", "Fresh Paint", "Second Street", "Plum", "Tin Roof", "Norra", "Big Tomorrow", "Yes Please"];
export function newcomer(s: S) {
  const count = (i: IndustryId) => s.rivals.filter((r) => r.industry === i).length; const inds = [...new Set(s.products.filter((p) => p.active).map((p) => cat(p.cat).industry))]; const ind = inds.sort((a, b) => count(a) - count(b))[0]; if (!ind) return;
  const mine = s.products.filter((p) => p.active && p.launched !== null && cat(p.cat).industry === ind); const g = SEGS.map((_, i) => [mine.reduce((a, p) => Math.max(a, funnel(s, p, s.cities[0], i).share), 0), i]).sort((a, b) => a[0] - b[0])[0][1];
  const name = pick(s, NEWCOMERS.filter((n) => !s.rivals.some((r) => r.name === n) && !s.brands.some((b) => b.name === n))) ?? "Newcomer"; const pos = POSITIONS.slice().sort((a, b) => b.fit[g] - a.fit[g])[0].id;
  s.rivals.push({ id: "new" + s.nid++, name, industry: ind, color: pick(s, ["#0f7f8a", "#b0533c", "#6a5acd", "#3f7d3a"]), position: pos, quality: 52, price: SEGS[g].price > 1.2 ? .8 : 1.1, design: [...industryOf(ind).prefs[g]], know: .35, mood: `New, and after your ${SEGS[g].name.toLowerCase()}` });
  say(s, "bad", `${name} opens its doors, and goes for ${SEGS[g].name.toLowerCase()}.`);
}
