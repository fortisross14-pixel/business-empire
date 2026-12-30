// Everything the player can do. Each returns null when done, or a short reason why not.
import { extrasOf, tierOf, usualPrice, FACTORY, PARK, SEGS, SHOPS, WEB, cat, chain, city, industryOf, lotRent, parseLot, position, type BrandMark, type ChiefRole, type CityId, type ParkKind } from "./data";
import { nid, rand, refreshCandidates, say, zeroKnow, type Building, type MadeBy, type Product, type S } from "./state";
import { labelCost, PROJECT_DAYS, devCost, devDays, extraSlots, redesignCost, studyCost, chiefSeats, companyValue, creditLimit, labSlots, lineOf, loanRate, person, productLimit, projectCost, qualityOf, ready, unitCostOf } from "./rules";
import { locked } from "./growth";
import { faceCost } from "./faces";
import { collNext, loseRegulars, outfit, priceShock, recipeShock, trendOf, typeOf } from "./goods";
import { faceSays, putFace } from "./playbook";
import { checkOpening, endPush } from "./launch";
import { labelOf, labelSays, meetLabel, usualLabel } from "./labels";

export type Done = string | null;
const NO_MONEY = "Not enough cash";
/** Pay for something that is an investment, not a running cost. */
function invest(s: S, amount: number): boolean { if (s.cash < amount) return false; s.cash -= amount; s.month.books.invested += amount; return true; }
function spend(s: S, amount: number, k: "marketing" | "research" | "other" | "fees"): boolean { if (s.cash < amount) return false; s.cash -= amount; s.month.books[k] += amount; return true; }

// ---------- brands and products ----------
/** New colors and logo for a brand. Free: it changes nothing but the looks. */
export function redress(s: S, id: string, o: { color: string; second: string; mark: BrandMark }): Done {
  const b = s.brands.find((x) => x.id === id); if (!b) return "No such brand"; if (o.color === o.second) return "Choose two different colors";
  if (b === s.brands[0] && s.color === b.color) s.color = o.color; Object.assign(b, { color: o.color, second: o.second, mark: o.mark }); say(s, "info", `${b.name} has a new look.`); return null;
}
export function createBrand(s: S, o: { name: string; color: string; second?: string; mark: BrandMark; position: string }): Done {
  const name = o.name.trim();
  if (!name) return "Give the brand a name";
  if (s.brands.some((b) => b.name.toLowerCase() === name.toLowerCase())) return "You already have a brand with that name";
  const no = s.brands.length ? locked(s, "brand") : null; if (no) return no;
  const cost = s.brands.length ? 60_000 : 0;
  if (cost && !spend(s, cost, "marketing")) return NO_MONEY;
  s.brands.push({ id: nid(s, "b"), ...o, name, rep: 30, know: zeroKnow(), born: s.day });
  say(s, "good", `${name} is born.`);
  return null;
}
export interface Draft { brandId: string; cat: string; name: string; design: number[]; material: number; price: number; targets: number[]; made: MadeBy; format: number; style: string; extras: string[]; effort: number; model?: number; /** what the pack promises; left out = what the brand stands for, if the quality allows it */ label?: string; /** a famous name */ face?: string }
/** Why these specials cannot be used, or null. */
export function extrasSay(s: S, catId: string, extras: string[]): Done {
  if (extras.length > extraSlots(s)) return `Up to ${extraSlots(s)} specials`;
  const x = extrasOf(extras, cat(catId).industry).find((e) => e.know > s.knowhow[catId]); return x ? `“${x.name}” needs ${x.know} know-how` : null;
}
const makerSays = (s: S, m: MadeBy): Done => (m?.kind === "supplier" ? locked(s, "supplier:" + m.id) : null);
export function createProduct(s: S, d: Draft): Done {
  if (!d.name.trim()) return "Give the product a name";
  if (s.products.filter((p) => p.active).length >= productLimit(s)) return s.stage < 2 ? "Your company is too small for another product. Grow first." : "Your headquarters cannot run more products. Upgrade it.";
  const no = locked(s, "tier:" + tierOf(d.cat)) ?? makerSays(s, d.made) ?? extrasSay(s, d.cat, d.extras); if (no) return no;
  if (!d.made) return "Choose who makes it"; if (d.made.kind === "supplier" && d.made.id === "works") return "That workshop works for another brand";
  if (d.made.kind === "factory") { const l = lineOf(s, d.made.line); if (!l || l.line.job) return "That production line is taken"; }
  const brand = s.brands.find((b) => b.id === d.brandId)!, q = qualityOf(s, d), label = d.label ?? usualLabel(brand, q); const nl = labelSays(label, q); if (nl) return nl;
  const nf = faceSays(s, d.face); if (nf) return nf; const days = devDays(s, d.cat, d.effort, d.extras.length); const fee = d.face ? faceCost(s) : 0, dev = devCost(s, d.cat, d.effort, d.extras.length);
  if (s.cash < fee + dev) return NO_MONEY; spend(s, dev, "research"); if (fee) spend(s, fee, "marketing"); const { face, ...rest } = d;
  const p: Product = { id: nid(s, "p"), ...rest, label, extras: [...d.extras], name: d.name.trim(), dev: days, devAll: days, stock: 0, unitCost: 0, quality: 0, know: zeroKnow(), version: 1, fresh: 1, born: s.day, launched: null, cover: 30, active: true, sold: 0, revenue: 0, profit: 0, days: [], share: {} };
  p.quality = qualityOf(s, p); p.unitCost = unitCostOf(s, p); outfit(s, p);
  s.products.push(p); if (face) putFace(s, p, face);
  if (d.made.kind === "factory") lineOf(s, d.made.line)!.line.job = { kind: "product", id: p.id };
  // It goes straight onto free shelves of this brand's shops.
  for (const h of s.shops) if (h.brandId === p.brandId && h.products.length < SHOPS[h.format].slots) h.products.push(p.id);
  say(s, "good", `Work on ${p.name} begins: ${days} days of development.`);
  return null;
}
export function redesign(s: S, id: string, o: { design: number[]; material: number; targets: number[]; style: string; extras: string[]; model?: number; face?: string; label?: string }): Done {
  const p = s.products.find((x) => x.id === id)!; const no = extrasSay(s, p.cat, o.extras); if (no) return no;
  const b = s.brands.find((x) => x.id === p.brandId)!, was = labelOf(p, b); if (o.label && o.label !== was) { const nl = labelSays(o.label, qualityOf(s, { ...p, material: o.material })); if (nl) return nl; }
  const face = o.face && o.face !== p.face?.id ? o.face : undefined, nf = faceSays(s, face); if (nf) return nf; const fee = face ? faceCost(s) : 0; if (s.cash < fee + redesignCost(s)) return NO_MONEY;
  spend(s, redesignCost(s), "research"); endPush(p); if (fee) spend(s, fee, "marketing"); const { face: _, label, ...rest } = o; loseRegulars(p, recipeShock(p, { ...p, ...rest })); Object.assign(p, rest); if (typeOf(p) === "fashion") { p.coll = collNext(s.day); p.bold = p.style === trendOf(s, p.coll); } if (label && label !== was) { p.label = label; meetLabel(p, b); } if (face) putFace(s, p, face); p.version++; p.fresh = 1; p.copied = undefined; if (p.launched !== null) p.again = true;
  say(s, "good", `${p.name} version ${p.version} is out.`);
  return null;
}
/** Another promise on the same product. */
export function setLabel(s: S, id: string, label: string): Done {
  const p = s.products.find((x) => x.id === id)!, b = s.brands.find((x) => x.id === p.brandId)!; if (labelOf(p, b) === label) return "It says that already"; const no = labelSays(label, p.quality); if (no) return no;
  if (!spend(s, labelCost(s), "marketing")) return NO_MONEY; p.label = label; meetLabel(p, b); say(s, "good", `${p.name} is now “${position(label).name}”.`); return null;
}
export function setPrice(s: S, id: string, price: number): Done { const q = s.products.find((x) => x.id === id)!; if (s.products.find((x) => x.id === id)!.sale) return "Not during the sale"; if (s.products.find((x) => x.id === id)!.push?.was !== undefined) return "Not during the limited edition"; loseRegulars(q, priceShock(q.price, Math.max(.1, price))); q.price = Math.max(.1, price); return null; }
export function setCover(s: S, id: string, days: number): Done { s.products.find((x) => x.id === id)!.cover = days; return null; }
function freeLine(s: S, productId: string) { for (const f of s.buildings) for (const l of f.lines) if (l.job?.kind === "product" && l.job.id === productId) l.job = null; }
export function setMaker(s: S, id: string, made: MadeBy): Done {
  const p = s.products.find((x) => x.id === id)!;
  if (made?.kind === "factory") { const l = lineOf(s, made.line); if (!l) return "No such line"; if (l.line.job) return "That production line is taken"; }
  const no = made?.kind === "supplier" && made.id === "works" ? (p.works ? null : "That workshop works for another brand") : makerSays(s, made); if (no) return no;
  freeLine(s, id); p.made = made;
  if (made?.kind === "factory") lineOf(s, made.line)!.line.job = { kind: "product", id };
  return null;
}
export function retire(s: S, id: string): Done {
  const p = s.products.find((x) => x.id === id)!;
  if (p.owed) { const back = p.owed * p.price; s.cash -= back; s.month.books.other += back; p.owed = 0; }
  freeLine(s, id); const lost = p.stock * p.unitCost; s.month.books.stock -= lost; s.month.books.other += lost; p.active = false; p.made = null; p.stock = 0;
  s.shops.forEach((h) => (h.products = h.products.filter((x) => x !== id)));
  s.listings = s.listings.filter((l) => l.product !== id);
  s.campaigns = s.campaigns.filter((c) => c.productId !== id);
  say(s, "info", `${p.name} is no longer made.`);
  return null;
}
/** A recipe that suits the chosen groups. Exact once the customers have been studied, a fair guess before. */
export function suggestDesign(s: S, catId: string, targets: number[]): number[] {
  const prefs = industryOf(cat(catId).industry).prefs;
  const t = targets.length ? targets : SEGS.map((_, i) => i);
  const avg = [0, 1, 2, 3].map((n) => t.reduce((a, g) => a + prefs[g][n], 0) / t.length);
  const known = s.studies.some((x) => x.endsWith("|" + catId));
  const v = known ? avg : avg.map((x) => x * .55 + .25 * .45);
  return toPoints(v);
}
/** Ten points shared over four wishes. */
export function toPoints(v: number[]): number[] {
  const sum = v.reduce((a, b) => a + b, 0) || 1;
  const raw = v.map((x) => (x / sum) * 10); const out = raw.map(Math.floor);
  let left = 10 - out.reduce((a, b) => a + b, 0);
  raw.map((x, i) => [x - out[i], i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return out.map((x) => x / 10);
}

// ---------- the park ----------
export const buildDays = (k: ParkKind, level: number) => (k === "factory" ? [25, 45, 70, 100][level] : 20 + level * 15);
export function build(s: S, plot: number, kind: Exclude<ParkKind, "hq">, level: number, name?: string): Done {
  const no = locked(s, kind === "factory" ? "factory:" + level : kind); if (no) return no;
  if (plot >= s.plots) return "Buy this land first";
  if (s.buildings.some((b) => b.plot === plot)) return "This plot is taken";
  if (kind !== "factory" && s.buildings.some((b) => b.kind === kind)) return "You already have one: upgrade it instead";
  const cost = kind === "factory" ? FACTORY[level].invest : PARK[kind].levels.slice(0, level + 1).reduce((a, l) => a + l.cost, 0);
  if (!invest(s, cost)) return NO_MONEY;
  const n = s.buildings.filter((b) => b.kind === "factory").length + 1;
  const b: Building = { id: nid(s, "k"), plot, kind, level, name: name || (kind === "factory" ? `Factory ${n}` : PARK[kind].name), ready: s.day + buildDays(kind, level), director: null, made: 0, lines: [] };
  if (kind === "factory") b.lines = Array.from({ length: FACTORY[level].lines }, () => ({ id: nid(s, "l"), job: null }));
  s.buildings.push(b);
  say(s, "info", `Building work starts: ${b.name}.`);
  return null;
}
export const upgradeCost = (b: Building) => (b.kind === "factory" ? (b.level < 3 ? Math.round((FACTORY[b.level + 1].invest - FACTORY[b.level].invest * .7) / 10_000) * 10_000 : null) : PARK[b.kind].levels[b.level + 1]?.cost ?? null);
/** Upgrades happen while the place keeps working. */
export function upgrade(s: S, id: string): Done {
  const b = s.buildings.find((x) => x.id === id)!; const cost = upgradeCost(b);
  if (cost === null) return "Already the best there is";
  const no = locked(s, b.kind === "factory" ? "factory:" + (b.level + 1) : b.kind); if (no) return no;
  if (!ready(s, b)) return "Still being built";
  if (!invest(s, cost)) return NO_MONEY;
  b.level++;
  while (b.kind === "factory" && b.lines.length < FACTORY[b.level].lines) b.lines.push({ id: nid(s, "l"), job: null });
  say(s, "good", `${b.name} upgraded.`);
  return null;
}
export const sellValue = (b: Building) => Math.round((b.kind === "factory" ? FACTORY[b.level].invest : PARK[b.kind].levels.slice(0, b.level + 1).reduce((a, l) => a + l.cost, 0)) * .5);
export function sellBuilding(s: S, id: string): Done {
  const b = s.buildings.find((x) => x.id === id)!;
  if (b.kind === "hq") return "You cannot sell your headquarters";
  if (b.lines.some((l) => l.job)) return "Empty its production lines first";
  s.cash += sellValue(b); s.month.books.invested -= sellValue(b);
  s.buildings = s.buildings.filter((x) => x !== b);
  return null;
}
export function moveBuilding(s: S, id: string, plot: number): Done {
  if (plot >= s.plots) return "Buy this land first";
  const b = s.buildings.find((x) => x.id === id)!; const other = s.buildings.find((x) => x.plot === plot);
  if (other) other.plot = b.plot;
  b.plot = plot; return null;
}
export const LAND_COST = 300_000;
export function buyLand(s: S): Done { const no = locked(s, "land"); if (no) return no; if (s.plots >= 12) return "The park is full"; if (!invest(s, LAND_COST)) return NO_MONEY; s.plots += 3; say(s, "good", "Three more plots are yours."); return null; }

// ---------- people ----------
export function hire(s: S, id: string, factoryId?: string): Done {
  const c = s.candidates.find((x) => x.id === id);
  if (!c) return "No longer available";
  if (c.role === "factory") {
    const f = s.buildings.find((b) => b.id === factoryId && b.kind === "factory");
    if (!f) return "Choose a factory for this director";
    if (f.director) s.people = s.people.filter((p) => p.id !== f.director);
    f.director = c.id;
  } else {
    const no = locked(s, "chiefs"); if (no) return no;
    const old = s.chiefs[c.role];
    if (!old && Object.keys(s.chiefs).length >= chiefSeats(s)) return "No free office. Upgrade your headquarters.";
    if (old) s.people = s.people.filter((p) => p.id !== old);
    s.chiefs[c.role] = c.id;
  }
  s.people.push(c); s.candidates = s.candidates.filter((x) => x !== c);
  say(s, "good", `${c.name} joins the company.`);
  return null;
}
export function fire(s: S, id: string): Done {
  const p = person(s, id); if (!p) return "Not found";
  if (s.cash < p.salary) return NO_MONEY;
  s.cash -= p.salary; s.month.books.salaries += p.salary;
  s.people = s.people.filter((x) => x.id !== id);
  s.buildings.forEach((b) => { if (b.director === id) b.director = null; });
  for (const r of Object.keys(s.chiefs) as ChiefRole[]) if (s.chiefs[r] === id) delete s.chiefs[r];
  return null;
}
export const SEARCH_COST = 8_000;
export function search(s: S): Done { if (!spend(s, SEARCH_COST, "other")) return NO_MONEY; refreshCandidates(s); return null; }

// ---------- shops ----------
export function rentShop(s: S, lot: string, brandId: string): Done {
  const l = parseLot(lot);
  if (!s.cities.includes(l.city)) return `Open an office in ${city(l.city).name} first`;
  if (s.shops.some((h) => h.lot === lot) || s.rivalShops.some((h) => h.lot === lot)) return "This place is taken";
  const no = locked(s, "shop:" + l.size); if (no) return no;
  const f = SHOPS[l.size];
  const gift = l.size === 0 && !s.shops.length && s.contacts?.includes("landlady"); if (!gift && !invest(s, f.fitout)) return NO_MONEY;
  const products = s.products.filter((p) => p.active && p.brandId === brandId).slice(0, f.slots).map((p) => p.id);
  s.shops.push({ id: nid(s, "s"), lot, brandId, format: l.size, products, ready: s.day + 10 + l.size * 8, takings: 0, profit: 0, month: 0, last: 0, lastProfit: 0, ...(gift ? { free: s.day + 360 } : {}) });
  say(s, "good", `${f.name} rented in ${city(l.city).districts[l.district].name}.`);
  return null;
}
export function closeShop(s: S, id: string): Done { const h = s.shops.find((x) => x.id === id)!; const fee = lotRent(h.lot); if (s.cash < fee) return NO_MONEY; s.cash -= fee; s.month.books.rent += fee; s.shops = s.shops.filter((x) => x.id !== id); return null; }
export function toggleShelf(s: S, shopId: string, productId: string): Done {
  const h = s.shops.find((x) => x.id === shopId)!;
  if (h.products.includes(productId)) { h.products = h.products.filter((x) => x !== productId); return null; }
  if (h.products.length >= SHOPS[h.format].slots) return "The shelves are full";
  h.products.push(productId); return null;
}
/** Why a chain would refuse a product, or null if it says yes. */
export function chainSays(s: S, chainId: string, productId: string): Done {
  const c = chain(chainId), p = s.products.find((x) => x.id === productId)!, b = s.brands.find((x) => x.id === p.brandId)!;
  const no = locked(s, "chain:" + chainId); if (no) return no;
  if (c.industries && !c.industries.includes(cat(p.cat).industry)) return "Does not sell this kind of thing";
  const shut = s.shut?.find((x) => x.chain === chainId && x.product === productId); if (shut) return `A rival has this shelf for ${shut.until - s.day} more days`;
  if (p.dev > 0 && p.quality < c.minQuality) return `Wants quality ${c.minQuality}`;
  if (p.quality < c.minQuality) return `Wants quality ${c.minQuality} (yours: ${Math.round(p.quality)})`;
  if (b.rep < c.minRep) return `Wants reputation ${c.minRep} (yours: ${Math.round(b.rep)})`;
  if (c.maxPrice && p.price > usualPrice(p.cat, p.format) * c.maxPrice) return "Too expensive for their shelves";
  return null;
}
/** What a chain asks once for putting a product on its shelves. */
export const listingFee = (s: S, chainId: string) => (s.perk === "merchant" ? 0 : chain(chainId).fee);
export function toggleListing(s: S, chainId: string, productId: string, c: CityId): Done {
  const at = s.listings.findIndex((l) => l.chain === chainId && l.product === productId && l.city === c);
  if (at >= 0) { s.listings.splice(at, 1); return null; }
  if (!s.cities.includes(c)) return `Open an office in ${city(c).name} first`;
  const no = chainSays(s, chainId, productId); if (no) return no;
  if (!spend(s, listingFee(s, chainId), "fees")) return NO_MONEY;
  s.listings.push({ chain: chainId, product: productId, city: c, since: s.day });
  say(s, "good", `${chain(chainId).name} now sells ${s.products.find((p) => p.id === productId)!.name} in ${city(c).name}.`);
  return null;
}
export function upgradeWeb(s: S): Done { const n = WEB[s.web + 1]; if (!n) return "Already the best there is"; if (!invest(s, n.cost)) return NO_MONEY; s.web++; say(s, "good", `${n.name} is live.`); return null; }
/** Aurelia costs nothing to those who start there. */
export const entryCost = (c: CityId) => city(c).entry || 300_000;
export function openCity(s: S, c: CityId): Done {
  if (s.cities.includes(c)) return "You are already there";
  const no = locked(s, "city"); if (no) return no;
  if (!invest(s, entryCost(c))) return NO_MONEY;
  s.cities.push(c); say(s, "good", `${s.company} arrives in ${city(c).name}.`); return null;
}

// ---------- marketing ----------
export function startCampaign(s: S, o: { city: CityId; brandId: string; productId: string | null; groups: number[]; medium: string; message: number; perDay: number; days: number }): Done {
  const no = locked(s, "media:" + o.medium); if (no) return no;
  if (!o.groups.length) return "Choose at least one customer group";
  if (s.cash < o.perDay * 7) return "You need at least a week of budget in cash";
  if (s.campaigns.length >= 12) return "Twelve campaigns at once is plenty";
  const p = s.products.find((x) => x.id === o.productId); const b = s.brands.find((x) => x.id === o.brandId)!;
  s.campaigns.push({ id: nid(s, "c"), name: p ? p.name : b.name, ...o, groups: [...o.groups], daysLeft: o.days, spent: 0, won: 0, begun: s.day });
  return null;
}
export function stopCampaign(s: S, id: string): Done { s.campaigns = s.campaigns.filter((c) => c.id !== id); return null; }
export function study(s: S, c: CityId, catId: string): Done {
  const k = `${c}|${catId}`; if (s.studies.includes(k)) return "Already studied";
  if (!spend(s, studyCost(s), "marketing")) return NO_MONEY;
  s.studies.push(k); const w = s.wishes?.[cat(catId).industry]; if (w) for (let i = 0; i < 2; i++) { const o = w.filter((x) => !x.known); if (o.length) o[Math.floor(rand(s) * o.length)].known = true; } say(s, "good", `Customer study ready: ${cat(catId).name} in ${city(c).name}.`); return null;
}
export function research(s: S, catId: string): Done {
  if (s.projects.length >= labSlots(s)) return labSlots(s) > 1 ? "The lab is full" : "One course at a time. A research lab can do more";
  if (s.projects.some((p) => p.cat === catId)) return "Already being researched";
  if (s.knowhow[catId] >= 100) return "Nothing left to learn";
  if (!spend(s, projectCost(s, catId), "research")) return NO_MONEY;
  s.projects.push({ cat: catId, left: PROJECT_DAYS, total: PROJECT_DAYS }); return null;
}

// ---------- deals ----------
export function acceptDeal(s: S, id: string, line: string): Done {
  const d = s.offers.find((x) => x.id === id); if (!d) return "The offer is gone";
  const no = locked(s, "contracts"); if (no) return no;
  const l = lineOf(s, line); if (!l || l.line.job) return "Choose a free production line";
  const q = qualityOf(s, { made: { kind: "factory", line }, material: 1, cat: d.cat });
  if (q < d.minQuality) return `They want quality ${d.minQuality}; this factory makes ${Math.round(q)}`;
  l.line.job = { kind: "deal", id }; s.offers = s.offers.filter((x) => x !== d); s.deals.push(d);
  say(s, "good", `Signed: ${cat(d.cat).name} for ${d.client}.`); return null;
}
export function endDeal(s: S, id: string): Done {
  const d = s.deals.find((x) => x.id === id)!; const fine = Math.round(d.perDay * d.price * 20);
  if (s.cash < fine) return NO_MONEY;
  s.cash -= fine; s.month.books.other += fine;
  s.deals = s.deals.filter((x) => x !== d); for (const f of s.buildings) for (const l of f.lines) if (l.job?.id === id) l.job = null;
  return null;
}
export function acceptLicence(s: S, id: string): Done { const d = s.licenceOffers.find((x) => x.id === id); if (!d) return "The offer is gone"; s.licenceOffers = s.licenceOffers.filter((x) => x !== d); s.licences.push(d); say(s, "good", `${d.partner} will sell ${d.item} under your name.`); return null; }
export function endLicence(s: S, id: string): Done { s.licences = s.licences.filter((x) => x.id !== id); return null; }

// ---------- money ----------
export function borrow(s: S, amount: number): Done {
  if (amount > creditLimit(s)) return "The bank will not lend that much";
  s.loans.push({ id: nid(s, "n"), amount, left: amount, rate: loanRate(s) }); s.cash += amount; s.month.books.borrowed += amount;
  say(s, "info", "The bank pays out your loan."); return null;
}
export function repay(s: S, id: string): Done { const l = s.loans.find((x) => x.id === id)!; const a = Math.min(l.left, Math.max(0, s.cash)); if (a <= 0) return NO_MONEY; s.cash -= a; l.left -= a; s.month.books.borrowed -= a; if (l.left < 1) s.loans = s.loans.filter((x) => x !== l); return null; }
export function sellShare(s: S, part: number): Done {
  const no = locked(s, "investors"); if (no) return no;
  if (s.sold + part > .49001) return "You must keep more than half";
  const v = Math.round(companyValue(s) * part * .9); if (v < 10_000) return "Investors are not interested yet";
  s.cash += v; s.sold += part; s.month.books.borrowed += v; say(s, "good", `Investors buy ${Math.round(part * 100)}% of the company.`); return null;
}
export function buyBack(s: S, part: number): Done { const v = Math.round(companyValue(s) * part * 1.15); if (s.sold < part - .001) return "You already own it"; if (s.cash < v) return NO_MONEY; s.cash -= v; s.sold = Math.max(0, s.sold - part); s.month.books.borrowed -= v; return null; }
export function rename(s: S, id: string, name: string): Done { const b = s.buildings.find((x) => x.id === id)!; if (name.trim()) b.name = name.trim().slice(0, 24); return null; }
