import { SEGS, WEB, city, type CityId } from "./data";
import { GOALS } from "./goals";
import { locked } from "./growth";
import { funnel } from "./market";
import { avgSales, avgWanted, creditLimit, monthlyCosts, qualityOf, ready, storageCap, storageUsed } from "./rules";
import { moveDue, moveText, payShelf } from "./season";
import { PLAYS, knowsPlay } from "./playbook";
import { profitOf, type S } from "./state";

export type Go = { place?: "park" | CityId; sheet?: string | null; select?: string; dialog?: Record<string, any>; lens?: string; product?: string };
export interface Tip { id: string; dept: string; tone: "todo" | "bad" | "idea"; title: string; line: string; button: string; go: Go }
/** What deserves attention, most urgent first. The first entry is what the coach card shows. */
export function advice(s: S): Tip[] {
  const out: Tip[] = []; const add = (t: Tip) => out.push(t);
  const f = s.buildings.filter((b) => b.kind === "factory"); const live = s.products.filter((p) => p.active);
  if (!s.brands.length) { add({ id: "brand", dept: "products", tone: "todo", title: "Name your brand", line: "Everything you sell will carry it.", button: "Create brand", go: { dialog: { kind: "brand" } } }); return out; }
  if (!f.length && !live.length && s.mode !== "founder" && !locked(s, "factory:0") && s.cash > 450_000) { add({ id: "factory", dept: "factories", tone: "todo", title: "Build your first factory", line: "The more you invest, the better it makes things.", button: "Choose a factory", go: { place: "park", dialog: { kind: "build", plot: [1, 2, 3, 4, 5].find((i) => !s.buildings.some((b) => b.plot === i)) ?? 1 } } }); return out; }
  for (const b of f) if (!b.director) add({ id: "dir" + b.id, dept: "people", tone: "todo", title: `${b.name} has no director`, line: "Half speed, and nobody watching quality.", button: "Hire a director", go: { dialog: { kind: "hire", role: "factory", factory: b.id } } });
  if (!live.length) { add({ id: "product", dept: "products", tone: "todo", title: "Design your first product", line: s.stage === 0 ? "One idea. A supplier will make it for you." : "Decide what it is and who it is for.", button: "New product", go: { dialog: { kind: "product" } } }); return out; }
  for (const p of live) {
    if (p.dev > 0) { const sells = s.listings.some((l) => l.product === p.id) || s.shops.some((h) => h.products.includes(p.id)) || s.web > 0; if (!sells) add({ id: "sell" + p.id, dept: "stores", tone: "todo", title: `Where will ${p.name} be sold?`, line: `Ready in ${p.dev} days. Find it a shelf now.`, button: "Put it on sale", go: { sheet: "stores" } }); continue; }
    if (!p.made) add({ id: "made" + p.id, dept: "products", tone: "bad", title: `Nobody makes ${p.name}`, line: "Give it a production line.", button: "Open product", go: { sheet: "products", product: p.id } });
    const sells = s.listings.some((l) => l.product === p.id) || s.shops.some((h) => h.products.includes(p.id)) || s.web > 0;
    if (!sells) add({ id: "sell" + p.id, dept: "stores", tone: "todo", title: `${p.name} is not on sale anywhere`, line: "Ask a store chain, or rent your own shop.", button: "Put it on sale", go: { sheet: "stores" } });
    else if (p.launched !== null) {
      const want = avgWanted(p, 7), got = avgSales(p, 7); if (want > got * 1.2 && want > 0 && p.days.length > 6) add({ id: "out" + p.id, dept: "factories", tone: "bad", title: `${p.name} sells out`, line: `${Math.round((1 - got / want) * 100)}% of buyers leave empty-handed. Make more, or ask more for it.`, button: "Fix production", go: { sheet: "factories" } });
      if (qualityOf(s, p) > 0 && p.fresh < .62) add({ id: "old" + p.id, dept: "products", tone: "idea", title: `${p.name} feels old`, line: s.season ? "A new version that answers a wish brings people back." : "A new version brings people back.", button: "Refresh it", go: { sheet: "products", product: p.id } });
    }
  }
  for (const m of moveDue(s).slice(0, 2)) { const d = m.day - s.day; if (d > 45) continue; const t = moveText(s, m); const g: Go = m.kind === "copy" ? { dialog: { kind: "product", id: m.product } } : m.kind === "shelf" ? { sheet: "ideas" } : m.kind === "ads" ? { sheet: "marketing", product: m.product } : { sheet: "products", product: m.product }; if (m.kind === "shelf" && s.cash < payShelf(s, m)) continue; add({ id: "move" + m.id, dept: "ideas", tone: d < 25 ? "bad" : "idea", title: t.title, line: `In ${Math.max(0, d)} days. ${t.answer}.`, button: m.kind === "copy" ? "New version" : m.kind === "shelf" ? "See the offer" : m.kind === "ads" ? "Plan a campaign" : "Look at the price", go: g }); }
  if (s.season && (s.ideas ?? 0) >= 2) { const p = PLAYS.find((x) => !knowsPlay(s, x.id) && s.stage >= x.stage && x.ideas <= s.ideas!); if (p) add({ id: "learn", dept: "ideas", tone: "idea", title: `You have ${s.ideas} ideas`, line: "Learn a new way to launch, sell or fight back.", button: "Open the playbook", go: { sheet: "ideas" } }); }
  if (live.some((p) => p.launched !== null) && !s.campaigns.length) {
    const p = live.find((x) => x.launched !== null)!; let weak = 0; for (const g of p.targets.length ? p.targets : [0]) weak += funnel(s, p, s.cities[0], g).know; weak /= p.targets.length || 1;
    if (weak < .5) add({ id: "camp", dept: "marketing", tone: "todo", title: weak < .15 ? "Nobody knows you yet" : "Too few people know you", line: `${Math.round(weak * 100)}% of ${SEGS[p.targets[0] ?? 0].name.toLowerCase()} in ${city(s.cities[0]).name} know ${p.name}.`, button: "Plan a campaign", go: { sheet: "marketing" } });
  }
  if (storageUsed(s) > storageCap(s) * .9) add({ id: "store", dept: "factories", tone: "bad", title: "Storage is nearly full", line: "Production will stop. A warehouse gives room.", button: "Go to the park", go: { place: "park", sheet: null } });
  if (!f.length && live.length && !locked(s, "factory:0") && s.cash > 420_000) add({ id: "own", dept: "factories", tone: "idea", title: "Make it yourself?", line: "Your own factory costs less per piece and can reach higher quality.", button: "Go to the park", go: { place: "park", sheet: null } });
  const need = monthlyCosts(s).reduce((a, x) => a + x.amount, 0); const last = s.months.at(-1); const pr = last ? profitOf(last.books) : 0;
  if (s.cash < need * 1.2) add({ id: "cash", dept: "finance", tone: "bad", title: "Cash is getting short", line: `Bills run at ${Math.round(need / 1000)}k a month.`, button: creditLimit(s) > 0 ? "See loans" : "Open finance", go: { sheet: "finance" } });
  for (const b of f) if (ready(s, b) && b.director && b.lines.some((l) => !l.job)) add({ id: "idle" + b.id, dept: "factories", tone: "idea", title: `${b.name} has a free line`, line: s.offers.length ? "Another company wants to rent it." : "Put a new product on it.", button: s.offers.length ? "See contracts" : "New product", go: s.offers.length ? { sheet: "deals" } : { dialog: { kind: "product" } } });
  if (s.licenceOffers.length) add({ id: "lic", dept: "deals", tone: "idea", title: "Someone wants your name", line: `${s.licenceOffers[0].partner} would pay to use your brand on ${s.licenceOffers[0].item}.`, button: "See the offer", go: { sheet: "deals" } });
  if (last && pr > 30_000 && s.cash > 900_000 && s.cities.length < 3 && !locked(s, "city")) add({ id: "city", dept: "stores", tone: "idea", title: "Ready for a second city?", line: "Same products, new customers.", button: "Look at the map", go: { place: (["aurelia", "norhaven", "costaverde"] as const).find((c) => !s.cities.includes(c)) } });
  if (s.web === 0 && s.months.length >= 2 && s.cash > WEB[1].cost * 5) add({ id: "web", dept: "stores", tone: "idea", title: "Sell online yourself", line: "A web shop reaches young and busy people everywhere.", button: "Open stores", go: { sheet: "stores" } });
  const g = GOALS.find((x) => !s.goals.includes(x.id)); if (g && !s.caseId && !s.season && !out.some((t) => t.tone !== "idea")) add({ id: "goal" + g.id, dept: "goals", tone: "idea", title: `Goal: ${g.name}`, line: g.line, button: "All goals", go: { dialog: { kind: "goals" } } });
  const rank = { todo: 0, bad: 1, idea: 2 }; return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
}
