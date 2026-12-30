import { CATEGORIES, FACTORY, INDUSTRIES, SEGS, SHOPS, MATERIALS, cat, city, chain, cityGroup, industryOf, lotRent, parseLot, position } from "./data";
import { addTo, clamp, DAYS, earn, emptyMonth, newPage, nid, pick, profitOf, rand, refreshCandidates, say, type Deal, type S } from "./state";
import { dayDemand, freightRate } from "./market";
import { ageing, closedNow, expected, gapOf, giftOf, morning, regularsDay, roomFor, sold as after, sortBoxes, typeOf } from "./goods";
import { FORGET, chief, companyValue, labSpeed, lineOf, lineOutput, monthlyCosts, person, pushPerDay, qualityOf, ready, repGoal, stockGoal, storageCap, storageUsed, unitCostOf, unitsPerDay, usual } from "./rules";
import { maybeEvent } from "./events";
import { checkGoals } from "./goals";
import { checkStage, locked, STAGES } from "./growth";
import { PROMISES } from "./starts";
import { checkCase } from "./cases";
import { checkOpening, endPush } from "./launch";
import { labelDay } from "./labels";
import { royaltyOf } from "./playbook";
import { seasonDay } from "./season";
import { faceOf } from "./faces";

/** One day of business. */
export function tick(s: S) {
  if (s.over || s.event || s.won || s.lost || s.opening || s.board) return;
  s.day++; newPage(s);
  const bk = s.month.books;

  // ---- finished building work ----
  for (const b of s.buildings) if (b.ready === s.day) say(s, "good", `${b.name} is ready.`);
  for (const h of s.shops) if (h.ready === s.day) say(s, "good", `Your ${SHOPS[h.format].name.toLowerCase()} in ${city(parseLot(h.lot).city).districts[parseLot(h.lot).district].name} opens today.`);

  morning(s);
  // ---- production ----
  // With little cash the makers send what can be paid. In long games they then only fill the shelves for ten days, a little of it on credit.
  const lately = s.season ? s.months.at(-1)?.books.sales ?? 0 : 0, credit = lately * .15, tight = s.cash < lately * .15;
  // When storage runs short, every product gets its part of the room.
  const ahead = (p: S["products"][number]) => typeOf(p) === "toys" && stockGoal(s, p) > expected(s, p) * p.cover * 1.02 && giftOf(s, p) !== null;
  // Nobody claims room for more than the maker can really send, and Christmas goods wait at the stores.
  const missing = (p: S["products"][number]) => (p.active && p.made && p.dev <= 0 && !closedNow(s, p) && !ahead(p) ? Math.max(0, Math.min(stockGoal(s, p) - p.stock, unitsPerDay(s, p) * (typeOf(p) === "food" ? gapOf(s, p) : 1))) * usual(p) * roomFor(p) : 0);
  const space = Math.max(0, storageCap(s) - storageUsed(s)), all = s.products.reduce((a, p) => a + missing(p), 0);
  for (const p of s.products) {
    if (!p.active) continue;
    if (p.dev > 0) { if (--p.dev <= 0) { p.dev = 0; p.fresh = 1; say(s, "good", p.made ? `${p.name} is ready. The first batch is being made.` : `${p.name} is ready, but nobody makes it yet.`); } continue; }
    if (!p.made) continue;
    const food = typeOf(p) === "food", days = food ? gapOf(s, p) : 1;
    const q = qualityOf(s, p), c = unitCostOf(s, p);
    // Whatever the shares say, nothing runs dry while there is room: a few days of stock always fit.
    const size = usual(p) * roomFor(p), room = ahead(p) || all <= space ? Infinity : Math.max(space * missing(p) / all / size, Math.min(Math.max(0, storageCap(s) - storageUsed(s)) / size, expected(s, p) * (food ? days : 4) - p.stock));
    let n = closedNow(s, p) || (food && (p.next ?? 0) > 0) ? 0 : Math.max(0, Math.min(unitsPerDay(s, p) * days, (tight ? Math.min(stockGoal(s, p), expected(s, p) * 10) : stockGoal(s, p)) - p.stock, room)); if (n * c >= s.cash) n = Math.min(n, Math.max(0, s.cash * .5, s.cash + credit) / c);
    if (!closedNow(s, p) && !(food && (p.next ?? 0) > 0)) { const goal = stockGoal(s, p), gap = goal - p.stock - n; p.short = gap <= goal * .08 ? undefined : room <= n * 1.001 ? "room" : unitsPerDay(s, p) * days <= n * 1.001 ? "maker" : "cash"; }
    if (n > 0) {
      p.unitCost = (p.unitCost * p.stock + c * n) / (p.stock + n);
      p.quality = p.stock > 0 ? (p.quality * p.stock + q * n) / (p.stock + n) : q;
      p.stock += n; if (food) { p.next = days; sortBoxes(p); } s.cash -= n * c; bk.stock += n * c;
      if (p.made.kind === "factory") { lineOf(s, p.made.line)!.f.made += n; s.knowhow[p.cat] = Math.min(60, Math.max(s.knowhow[p.cat], s.knowhow[p.cat] + .045)); }
    }
    // Goods people have already paid for leave the shelf first.
    if (p.owed) { const n = Math.min(p.owed, p.stock), c = n * p.unitCost; p.stock -= n; p.owed = p.owed - n < .5 ? 0 : p.owed - n; bk.cogs += c; bk.stock -= c; bk.units += n; p.sold += n; earn(s, p.id, 0, -c); }
    if (p.push && s.day >= p.push.until) { if (p.push.kind === "limited") say(s, "info", `The limited edition of ${p.name} is over. It has its old price again.`); endPush(p); }
    if (p.sale && s.day >= p.sale.until) { p.price = p.sale.was; p.sale = undefined; }
    if (p.only && s.day >= p.only.until) { say(s, "info", `Every chain can sell ${p.name} now.`); p.only = undefined; }
    if (p.face && s.day >= p.face.until) { say(s, "info", `The year with ${faceOf(p.face.id)?.name ?? "the famous name"} on ${p.name} is over.`); p.face = undefined; }
    p.fresh = Math.max(Math.min(p.fresh, .35), p.fresh - ageing(p) * (s.season ? .6 : 1));
  }
  for (const d of [...s.deals]) {
    const l = s.buildings.flatMap((f) => f.lines.map((line) => ({ f, line }))).find((x) => x.line.job?.id === d.id);
    const n = l && ready(s, l.f) ? Math.min(d.perDay, lineOutput(s, l.f) / cat(d.cat).price) : 0;
    if (n > 0 && l) {
      const c = unitCostOf(s, { made: { kind: "factory", line: l.line.id }, material: 1, cat: d.cat });
      s.cash += n * (d.price - c); bk.deals += n * d.price; bk.cogs += n * c; earn(s, "*", n * d.price, n * (d.price - c)); d.earned += n * (d.price - c); d.made += n; l.f.made += n;
      s.knowhow[d.cat] = Math.min(60, Math.max(s.knowhow[d.cat], s.knowhow[d.cat] + .03));
    }
    if (n < d.perDay * .98) { const fine = (d.perDay - n) * d.price * .15; d.missed += d.perDay - n; s.cash -= fine; bk.other += fine; }
    if (--d.daysLeft <= 0) { s.deals = s.deals.filter((x) => x !== d); if (l) l.line.job = null; say(s, "info", `The contract with ${d.client} is complete.`); }
  }

  // ---- sales ----
  const demand = dayDemand(s);
  for (const p of s.products) {
    if (!p.active || p.launched === null) continue;
    const mine = demand.filter((x) => x.p === p);
    const want = mine.reduce((a, x) => a + x.units, 0);
    const part = want > 0 ? Math.min(1, p.stock / want) : 0;
    let sold = 0, profit = 0;
    for (const x of mine) for (const [key, w] of Object.entries(x.ways)) {
      const u = w.units * part; if (u <= 0) continue;
      const gross = u * p.price, cut = gross * (w.cut + royaltyOf(p)), fr = w.kind === "web" ? 0 : gross * freightRate(s, x.city), cg = u * p.unitCost;
      s.cash += gross - cut - fr; sold += u; profit += gross - cut - fr - cg;
      bk.sales += gross; bk.fees += cut; bk.freight += fr; bk.cogs += cg; bk.stock -= cg; bk.units += u;
      addTo(s.month.byCity, x.city, gross); addTo(s.month.byChannel, w.kind === "shop" ? "Own shops" : w.kind === "web" ? "Web shop" : chain(key.slice(6)).name, gross);
      if (w.shop) { const h = s.shops.find((k) => k.id === w.shop); if (h) { h.takings += gross; h.month += gross; h.profit += gross - fr - cg; } }
    }
    p.stock = Math.max(0, p.stock - sold); after(s, p, sold); p.sold += sold; p.revenue += sold * p.price; p.profit += profit; if (sold > 0) earn(s, p.id, sold * p.price, profit);
    p.days.push({ u: sold, lost: want - sold }); if (p.days.length > 60) p.days.shift();
    for (const x of mine) if (x.won) { regularsDay(s, p, x.city, x.won, part); }
    if (want > 0 && mine.some((x) => x.won)) { const r = mine.reduce((a, x) => a + x.units * (x.loyal ?? 0), 0) / want; p.loyal = (p.loyal ?? 0) * .9 + r * .1; }
    // People who buy it tell others.
    for (const x of mine) if (x.units > 0) { const pop = city(x.city).people; const talk = Math.min(.004, x.units * part * 3 / pop) * (p.quality / 50); for (let g = 0; g < SEGS.length; g++) p.know[x.city][g] = clamp(p.know[x.city][g] + talk * (1 - p.know[x.city][g])); }
  }

  // ---- marketing ----
  for (const c of [...s.campaigns]) {
    if (s.cash < c.perDay) { s.campaigns = s.campaigns.filter((x) => x !== c); say(s, "bad", `The ${c.name} campaign stops: no cash.`); continue; }
    s.cash -= c.perDay; bk.marketing += c.perDay; c.spent += c.perDay;
    const rate = pushPerDay(s, c); const b = s.brands.find((x) => x.id === c.brandId)!; const p = s.products.find((x) => x.id === c.productId);
    for (let g = 0; g < SEGS.length; g++) {
      const pop = cityGroup(c.city, g);
      if (p) { const a = p.know[c.city][g]; p.know[c.city][g] = clamp(a + rate[g] * (1 - a)); c.won += (p.know[c.city][g] - a) * pop; }
      const a = b.know[c.city][g]; b.know[c.city][g] = clamp(a + rate[g] * (p ? .4 : 1) * (1 - a)); if (!p) c.won += (b.know[c.city][g] - a) * pop;
    }
    if (--c.daysLeft <= 0) { s.campaigns = s.campaigns.filter((x) => x !== c); say(s, "info", `The ${c.name} campaign ends. ${Math.round(c.won / 100) * 100} more people know you.`); }
  }
  labelDay(s);
  for (const b of s.brands) {
    const shops = s.shops.filter((h) => h.brandId === b.id && ready(s, h));
    for (const cid of s.cities) for (let g = 0; g < SEGS.length; g++) {
      const lift = shops.reduce((a, h) => { const l = parseLot(h.lot); return l.city === cid ? a + [.0005, .0011, .0042][h.format] * SEGS[g].shop.own : a; }, 0);
      const k = b.know[cid][g]; b.know[cid][g] = clamp(k + lift * (1 - k) - k * FORGET * .7);
    }
    // Reputation drifts towards what customers experience.
    const goal = repGoal(s, b); if (goal !== null) b.rep += (goal - b.rep) * .006;
  }
  for (const p of s.products) if (p.active) for (const cid of s.cities) p.know[cid] = p.know[cid].map((k, g) => (s.brands.find((b) => b.id === p.brandId)?.club === g ? k : k * (1 - FORGET)));

  // ---- running costs, a thirtieth each day ----
  const run = monthlyCosts(s); const day = (i: number) => run[i].amount / DAYS;
  s.cash -= day(0) + day(1) + day(2) + day(3) + day(5) + day(6); bk.marketing += day(6);
  bk.salaries += day(0); bk.upkeep += day(1); bk.rent += day(2); bk.shopStaff += day(3); bk.interest += day(5);
  for (const l of s.licences) { const m = l.perMonth / DAYS; s.cash += m; bk.licences += m; earn(s, "*", m, m); l.earned += m; l.daysLeft--; }
  s.licences.filter((l) => l.daysLeft <= 0).forEach((l) => say(s, "info", `The ${l.partner} licence ends.`));
  s.licences = s.licences.filter((l) => l.daysLeft > 0);
  // Loans are paid back over three years.
  for (const l of [...s.loans]) { const a = Math.min(l.left, l.amount / 1080); l.left -= a; s.cash -= a; bk.borrowed -= a; if (l.left < 1) s.loans = s.loans.filter((x) => x !== l); }

  // ---- research ----
  for (const p of [...s.projects]) {
    p.left -= labSpeed(s);
    if (p.left <= 0) { s.projects = s.projects.filter((x) => x !== p); s.knowhow[p.cat] = Math.min(100, s.knowhow[p.cat] + 20); say(s, "good", `The lab makes progress in ${cat(p.cat).name.toLowerCase()}: know-how ${Math.round(s.knowhow[p.cat])}.`); }
  }

  if (s.day % DAYS === 0) closeMonth(s);
  if (s.day % 7 === 0) weekly(s);
  maybeEvent(s);
  if (s.caseId) checkCase(s); else if (!s.season) checkGoals(s);
  if (!s.caseId && checkStage(s)) say(s, "good", `${s.company} is now a ${STAGES[s.stage].name.toLowerCase()}.`);
  if (s.angel && !s.angel.done && !s.event) promise(s);
  if (!s.over) checkOpening(s);
  seasonDay(s);

  // ---- running out of money ----
  if (s.cash < 0) {
    s.broke++;
    if (s.broke === 1) say(s, "bad", "The account is empty. You have 60 days to fix it. A bank loan helps.");
    if (s.broke >= 60) { s.over = true; }
  } else s.broke = 0;
}

/** The angel looks at the promise every day: a cheque when it is kept, more of the company when it is not. */
function promise(s: S) {
  const a = s.angel!, p = PROMISES[a.round]; const best = Math.max(s.month.books.sales, s.months.at(-1)?.books.sales ?? 0); const kept = best >= p.goal; if (!kept && s.day < a.due) return;
  const first = a.name.split(" ")[0]; let text: string;
  if (kept) { s.cash += p.cheque; s.month.books.borrowed += p.cheque; text = `“${p.text}”: done. ${first} writes the next cheque.`; }
  else { const more = Math.min(.08, .49 - s.sold); s.sold += more; text = `“${p.text}” did not happen in time.`; }
  a.round++; a.done = a.round >= PROMISES.length; if (!a.done) a.due = s.day + PROMISES[a.round].months * 30 - (kept ? 0 : 180);
  s.event = { id: "angel", art: kept ? "star" : "alert", title: kept ? "Promise kept" : `${first} is disappointed`, text, data: {}, options: [{ label: kept ? "Thank you" : "Understood", effect: kept ? `$${p.cheque.toLocaleString("en-US")} is in your account` : `${first} now owns ${Math.round(s.sold * 100)}% of the company`, run: "none" }] };
}

function weekly(s: S) {
  for (const p of s.products) if (p.active && p.launched !== null) {
    const w = p.days.slice(-7); const u = w.reduce((a, d) => a + d.u, 0), l = w.reduce((a, d) => a + d.lost, 0);
    if (l > u * .25 && l > 0) say(s, "bad", `${p.name} is running out: ${Math.round(l / (l + u) * 100)}% of buyers go home with nothing.`);
  }
  if (storageUsed(s) > storageCap(s) * .97) say(s, "bad", "Storage is full. Build or upgrade the warehouse.");
}

const CLIENTS = [["Hotel Marina", "#2f6fd0"], ["Bravo Air", "#c9523f"], ["ValueMart own label", "#d9402f"], ["City Gyms", "#4f9d4a"], ["Penny's", "#c9523f"], ["Nordic Goods", "#5b7d8c"], ["Family Box", "#e8912d"], ["Grand & Co own label", "#7a2f4b"]];
const LICENSE_ITEMS = [["Wellcraft", "phone cases"], ["Casa Linda", "bed linen"], ["Morning Mug Co", "mugs"], ["Paperwise", "notebooks"], ["Sunny Socks", "socks"], ["Little Star", "lunch boxes"], ["Aroma House", "candles"], ["Riviera", "beach towels"]];

export function makeOffers(s: S) {
  s.offers = s.offers.filter((o) => o.expires > s.day); s.licenceOffers = s.licenceOffers.filter((o) => o.expires > s.day);
  const factories = locked(s, "contracts") ? [] : s.buildings.filter((b) => b.kind === "factory");
  const n = factories.length ? 1 + (rand(s) < .5 ? 1 : 0) : 0;
  for (let i = 0; i < n && s.offers.length < 4; i++) {
    const f = pick(s, factories);
    // Mostly things this company already knows how to make.
    const inds = new Set(s.products.filter((p) => p.active).map((p) => cat(p.cat).industry)); inds.add(s.industry);
    const c = pick(s, CATEGORIES.filter((x) => inds.has(x.industry) || rand(s) < .1));
    const [client, color] = pick(s, CLIENTS); const months = 3 + Math.floor(rand(s) * 7);
    const perDay = Math.round(FACTORY[f.level].out * (.45 + rand(s) * .45) / c.price);
    const base = c.cost * 1.06; const d: Deal = { id: nid(s, "d"), client, color, cat: c.id, perDay: Math.max(1, perDay), price: Math.round(base * (1.22 + rand(s) * .3) * 100) / 100, minQuality: Math.round((FACTORY[f.level].machines + 8 + rand(s) * 16) / 2) * 2, days: months * 30, daysLeft: months * 30, expires: s.day + 60, made: 0, missed: 0, earned: 0 };
    s.offers.push(d);
  }
  if (!locked(s, "licences")) for (const b of s.brands) {
    const fame = s.cities.reduce((a, c) => a + b.know[c].reduce((x, k, i) => x + k * cityGroup(c, i), 0), 0);
    if (fame > 60_000 && b.rep > 32 && rand(s) < .45 && s.licenceOffers.length < 3 && s.licences.filter((l) => l.brandId === b.id).length < 4) {
      const [partner, item] = pick(s, LICENSE_ITEMS); const months = 6 + Math.floor(rand(s) * 7);
      s.licenceOffers.push({ id: nid(s, "e"), partner, item, brandId: b.id, perMonth: Math.round(fame * (b.rep / 100) * (.055 + rand(s) * .05) / 100) * 100, drain: Math.round(2 + rand(s) * 5), daysLeft: months * 30, days: months * 30, expires: s.day + 60, earned: 0 });
    }
  }
}

function closeMonth(s: S) {
  const bk = s.month.books; const before = profitOf(bk);
  if (before > 0) { const t = before * .2; bk.tax += t; s.cash -= t; }
  // Investors expect their part of the profit.
  if (s.sold > 0 && profitOf(bk) > 0) { const div = profitOf(bk) * s.sold * .5; s.cash -= div; bk.other += div; }
  s.month.cash = s.cash; s.months.push(s.month); s.month.value = companyValue(s);
  if (s.months.length > 60) s.earlier += s.months.shift()!.books.sales;
  s.month = emptyMonth(Math.floor(s.day / DAYS));
  for (const h of s.shops) { h.last = h.month; h.month = 0; h.lastProfit = h.profit - lotRent(h.lot) - (h.ready <= s.day ? SHOPS[h.format].staff : 0); h.profit = 0; }
  for (const p of s.people) {
    p.xp += p.trait === "mentor" ? 2 : 1;
    if (p.xp >= 10 && p.craft + p.drive < 10) { p.xp = 0; if (p.craft < 5) p.craft += .5; if (p.drive < 5) p.drive += .5; p.salary = Math.round(p.salary * 1.1 / 100) * 100; say(s, "good", `${p.name} is getting better at the job.`); }
  }
  refreshCandidates(s); makeOffers(s); if (!s.season) rivalsMove(s);
}

function rivalsMove(s: S) {
  for (const r of s.rivals) {
    r.quality = clamp(r.quality + .1 + rand(s) * .22, 0, 88);
    const mine = s.products.filter((p) => p.active && p.launched !== null && cat(p.cat).industry === r.industry);
    const top = Math.max(0, ...mine.flatMap((p) => Object.values(p.share) as number[]));
    const home = position(r.position);
    const base = { value: .7, everyday: 1, young: .78, care: 1.05, premium: 1.35, luxury: 1.55 }[home.id] ?? 1;
    if (top > .16 && rand(s) < .3) {
      const cut = home.id !== "luxury" && home.id !== "premium" && rand(s) < .55;
      if (cut && r.price > base * .8) { r.price *= .94; r.mood = "Cutting prices"; say(s, "bad", `${r.name} cuts prices to hold you off.`); }
      else if (r.know < .92) { r.know = Math.min(.92, r.know + .05); r.mood = "Advertising hard"; say(s, "bad", `${r.name} launches a big campaign.`); }
    } else if (rand(s) < .06) { r.quality = Math.min(88, r.quality + 4); r.mood = "New model"; if (mine.length) say(s, "info", `${r.name} brings out a better model.`); }
    else { r.price += (base - r.price) * .08; r.mood = "Steady"; }
  }
}
export { INDUSTRIES, MATERIALS, person, chief };
