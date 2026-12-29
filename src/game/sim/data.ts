// Static data for Business Empire 3: customer groups, products, cities, media, shops and buildings.
// Arrays over customer groups always follow the order of SEGS.

export type IndustryId = "beauty" | "toys" | "food" | "fashion" | "tech";
export type CityId = "aurelia" | "norhaven" | "costaverde";

// ---------- customer groups ----------
export interface Seg {
  id: string; name: string; short: string; blurb: string; color: string;
  price: number;   // how much a high price puts them off
  quality: number; // how much quality matters
  image: number;   // how much brand reputation matters
  spend: number;   // spending compared with the average person
  shop: { own: number; mart: number; dept: number; spec: number; online: number };
}
export const SEGS: Seg[] = [
  { id: "students", name: "Students", short: "Students", blurb: "16–24, tight budget, always online", color: "#2fa8a0", price: 1.5, quality: .55, image: .7, spend: .6, shop: { own: .6, mart: .55, dept: .2, spec: .55, online: .95 } },
  { id: "trend", name: "Trendsetters", short: "Trend", blurb: "20–34, first to try, loves a look", color: "#e2557b", price: .85, quality: .8, image: 1.3, spend: 1.05, shop: { own: .95, mart: .25, dept: .5, spec: .7, online: .85 } },
  { id: "pros", name: "Young professionals", short: "Pros", blurb: "25–39, good income, little time", color: "#3d6fd9", price: .75, quality: 1.1, image: .9, spend: 1.35, shop: { own: .75, mart: .45, dept: .6, spec: .65, online: .85 } },
  { id: "families", name: "Young families", short: "Families", blurb: "28–45 with kids, practical", color: "#e8912d", price: 1.15, quality: .9, image: .5, spend: 1.2, shop: { own: .5, mart: .9, dept: .45, spec: .7, online: .6 } },
  { id: "homes", name: "Settled households", short: "Settled", blurb: "45–64, steady and loyal", color: "#6a9a3b", price: 1, quality: 1, image: .6, spend: 1.1, shop: { own: .55, mart: .8, dept: .7, spec: .55, online: .4 } },
  { id: "affluent", name: "Affluent", short: "Affluent", blurb: "35–65, pays for the best", color: "#8a63c9", price: .35, quality: 1.4, image: 1.4, spend: 2.1, shop: { own: .95, mart: .15, dept: .95, spec: .55, online: .5 } },
  { id: "value", name: "Bargain hunters", short: "Bargain", blurb: "All ages, price comes first", color: "#c9523f", price: 1.8, quality: .4, image: .25, spend: .65, shop: { own: .3, mart: 1, dept: .15, spec: .3, online: .6 } },
  { id: "seniors", name: "Seniors", short: "Seniors", blurb: "65+, trusts what they know", color: "#5b7d8c", price: 1.05, quality: 1.05, image: .8, spend: .85, shop: { own: .55, mart: .8, dept: .85, spec: .4, online: .15 } },
];
export const segIndex = (id: string) => SEGS.findIndex((s) => s.id === id);

// ---------- industries and what people want from them ----------
export interface Industry { id: IndustryId; name: string; line: string; color: string; needs: [string, string, string, string]; prefs: number[][] }
export const INDUSTRIES: Industry[] = [
  { id: "beauty", name: "Beauty", line: "Loyal buyers, strong margins", color: "#d9688f", needs: ["Results", "Natural", "Glamour", "Gentle"], prefs: [
    [.35, .15, .3, .2], [.2, .25, .45, .1], [.45, .25, .2, .1], [.15, .3, .05, .5], [.4, .25, .1, .25], [.4, .1, .45, .05], [.4, .1, .15, .35], [.3, .2, .05, .45]] },
  { id: "toys", name: "Toys", line: "Big Christmas, fickle fashions", color: "#e8912d", needs: ["Fun", "Learning", "Safety", "Collectible"], prefs: [
    [.4, .05, .05, .5], [.35, .1, .05, .5], [.35, .3, .1, .25], [.3, .25, .4, .05], [.3, .35, .25, .1], [.15, .45, .15, .25], [.6, .1, .25, .05], [.25, .35, .35, .05]] },
  { id: "food", name: "Food", line: "Huge volume, thin margins", color: "#c9523f", needs: ["Taste", "Healthy", "Easy", "Treat"], prefs: [
    [.4, .05, .3, .25], [.35, .3, .1, .25], [.2, .4, .35, .05], [.25, .35, .3, .1], [.45, .3, .1, .15], [.4, .25, .05, .3], [.55, .05, .25, .15], [.4, .4, .1, .1]] },
  { id: "fashion", name: "Fashion", line: "Image is everything", color: "#8a63c9", needs: ["Style", "Comfort", "Durable", "Status"], prefs: [
    [.5, .25, .1, .15], [.55, .05, .05, .35], [.35, .25, .15, .25], [.1, .4, .45, .05], [.15, .4, .4, .05], [.3, .1, .1, .5], [.15, .3, .5, .05], [.05, .55, .35, .05]] },
  { id: "tech", name: "Electronics", line: "Costly to make, high prices", color: "#3d6fd9", needs: ["Power", "Design", "Easy to use", "Reliable"], prefs: [
    [.45, .25, .1, .2], [.25, .55, .1, .1], [.4, .25, .15, .2], [.1, .1, .4, .4], [.15, .1, .35, .4], [.3, .45, .1, .15], [.3, .05, .2, .45], [.05, .05, .55, .35]] },
];
export const industryOf = (id: IndustryId) => INDUSTRIES.find((i) => i.id === id)!;

export interface Category { id: string; industry: IndustryId; name: string; price: number; cost: number; spend: number; aff: number[]; xmas?: number; summer?: number }
/** price = what shoppers usually pay; cost = making one with good materials; spend = $ per person per month. */
export const CATEGORIES: Category[] = [
  { id: "cleanser", industry: "beauty", name: "Face cleanser", price: 14, cost: 3.4, spend: 2.81, aff: [1.2, 1.1, 1.1, 1, 1, .9, .9, .8] },
  { id: "moisturizer", industry: "beauty", name: "Moisturizer", price: 28, cost: 6.4, spend: 3.29, aff: [.7, .9, 1.1, .9, 1.2, 1.2, .7, 1.4] },
  { id: "sunscreen", industry: "beauty", name: "Sunscreen", price: 18, cost: 4.4, spend: 2.44, aff: [.9, 1, 1, 1.5, 1, 1, .7, 1], summer: .6 },
  { id: "serum", industry: "beauty", name: "Face serum", price: 48, cost: 10.1, spend: 2.93, aff: [.5, 1.3, 1.2, .6, 1.1, 1.6, .4, 1] },
  { id: "plush", industry: "toys", name: "Plush toy", price: 22, cost: 5.5, spend: 2.32, aff: [.8, .9, .7, 1.9, .9, .9, 1, 1.1], xmas: .9 },
  { id: "boardgame", industry: "toys", name: "Board game", price: 32, cost: 8, spend: 2.44, aff: [1.2, 1.2, 1.3, 1.2, 1, .9, .7, .7], xmas: 1 },
  { id: "actionfig", industry: "toys", name: "Action figure", price: 18, cost: 4.4, spend: 2.44, aff: [1.2, 1.3, .8, 1.6, .7, .6, 1, .5], xmas: 1 },
  { id: "buildingset", industry: "toys", name: "Building set", price: 45, cost: 11.8, spend: 2.81, aff: [.8, 1, 1.1, 1.7, 1, 1.2, .6, .8], xmas: 1.1 },
  { id: "chips", industry: "food", name: "Chips", price: 3.5, cost: 0.97, spend: 3.66, aff: [1.6, 1.1, .9, 1.2, .9, .5, 1.3, .5] },
  { id: "cereal", industry: "food", name: "Breakfast cereal", price: 5, cost: 1.4, spend: 3.42, aff: [1.1, .8, .9, 1.7, 1, .7, 1.1, .8] },
  { id: "cookies", industry: "food", name: "Cookies", price: 4.2, cost: 1.1, spend: 3.29, aff: [1.1, .9, .9, 1.4, 1, .8, 1.1, 1.1], xmas: .4 },
  { id: "readymeal", industry: "food", name: "Ready meal", price: 8, cost: 2.5, spend: 4.15, aff: [1.3, 1, 1.7, .9, .8, .8, 1, .9] },
  { id: "tshirt", industry: "fashion", name: "T-shirt", price: 24, cost: 5.7, spend: 3.17, aff: [1.4, 1.4, 1, 1.1, .8, .8, 1.1, .6], summer: .4 },
  { id: "denim", industry: "fashion", name: "Jeans", price: 70, cost: 16.8, spend: 3.17, aff: [1.3, 1.4, 1.1, 1, 1, .9, .8, .5] },
  { id: "activewear", industry: "fashion", name: "Activewear", price: 55, cost: 12.6, spend: 2.93, aff: [1.2, 1.4, 1.6, .9, .8, 1.1, .5, .4] },
  { id: "handbag", industry: "fashion", name: "Handbag", price: 180, cost: 38.6, spend: 2.93, aff: [.4, 1.4, 1.3, .6, 1, 2.2, .2, .8], xmas: .5 },
  { id: "earbuds", industry: "tech", name: "Earbuds", price: 90, cost: 26.9, spend: 3.29, aff: [1.7, 1.4, 1.4, .8, .7, .9, .8, .3], xmas: .5 },
  { id: "headphones", industry: "tech", name: "Headphones", price: 140, cost: 41.2, spend: 3.05, aff: [1.4, 1.4, 1.4, .7, .8, 1.3, .5, .4], xmas: .5 },
  { id: "smartwatch", industry: "tech", name: "Smartwatch", price: 220, cost: 67.2, spend: 3.54, aff: [.7, 1.2, 1.7, .9, 1, 1.4, .3, .9], xmas: .5 },
  { id: "smartspeaker", industry: "tech", name: "Smart speaker", price: 110, cost: 33.6, spend: 2.93, aff: [.7, 1, 1.3, 1.4, 1.1, 1.2, .6, .8], xmas: .7 },
];
export const cat = (id: string) => CATEGORIES.find((c) => c.id === id)!;

// ---------- brands ----------
export interface Positioning { id: string; name: string; line: string; fit: number[] }
export const POSITIONS: Positioning[] = [
  { id: "value", name: "Honest value", line: "Good enough, great price", fit: [.2, -.25, -.1, .15, .15, -.5, .4, .1] },
  { id: "everyday", name: "Everyday favourite", line: "For everybody, every day", fit: [.05, 0, .1, .2, .2, -.1, .05, .2] },
  { id: "young", name: "Young & bold", line: "Loud, fun and new", fit: [.4, .4, .1, -.05, -.25, -.1, 0, -.45] },
  { id: "care", name: "Caring & natural", line: "Good for you and the planet", fit: [.05, .2, .2, .3, .1, .05, -.2, .15] },
  { id: "premium", name: "Premium", line: "A clear step up", fit: [-.15, .15, .35, 0, .15, .3, -.45, .1] },
  { id: "luxury", name: "Luxury", line: "Rare, beautiful, expensive", fit: [-.35, .3, .15, -.35, -.05, .6, -.7, -.05] },
];
export const position = (id: string) => POSITIONS.find((p) => p.id === id)!;
export const BRAND_COLORS = ["#e2557b", "#e8912d", "#f0c02e", "#4f9d4a", "#1f8f86", "#2f6fd0", "#7a57c2", "#b8433a", "#2b3a4a", "#8c6239"];
export const BRAND_MARKS = ["circle", "square", "diamond", "shield", "leaf", "star", "bolt", "drop"] as const;
export type BrandMark = typeof BRAND_MARKS[number];

// ---------- making things ----------
export interface Material { name: string; cost: number; quality: number }
export const MATERIALS: Material[] = [
  { name: "Basic", cost: .78, quality: 4 },
  { name: "Good", cost: 1, quality: 10 },
  { name: "Fine", cost: 1.35, quality: 16 },
  { name: "Finest", cost: 1.85, quality: 21 },
];
export interface FactoryLevel { name: string; invest: number; lines: number; out: number; machines: number; cost: number; upkeep: number }
/** out = retail value one line can make per day at usual prices. */
export const FACTORY: FactoryLevel[] = [
  { name: "Workshop", invest: 350_000, lines: 1, out: 7_500, machines: 20, cost: 1.08, upkeep: 6_000 },
  { name: "Plant", invest: 900_000, lines: 2, out: 12_000, machines: 30, cost: 1, upkeep: 16_000 },
  { name: "Modern plant", invest: 2_800_000, lines: 3, out: 21_000, machines: 40, cost: .91, upkeep: 48_000 },
  { name: "Gigafactory", invest: 9_000_000, lines: 4, out: 38_000, machines: 48, cost: .83, upkeep: 110_000 },
];
/** Ready-made goods that carry our label. */
export interface Supplier { id: string; name: string; line: string; quality: number; cost: number; out: number }
export const SUPPLIERS: Supplier[] = [
  { id: "basicline", name: "BasicLine Imports", line: "Cheap and plain", quality: 28, cost: 1.3, out: 7_000 },
  { id: "makewell", name: "Makewell & Sons", line: "Decent, dependable", quality: 42, cost: 1.62, out: 10_000 },
  { id: "atelier9", name: "Atelier Nine", line: "Fine work, small runs", quality: 60, cost: 2.15, out: 5_000 },
];

export type ParkKind = "hq" | "factory" | "warehouse" | "lab" | "studio";
export interface ParkLevel { name: string; cost: number; upkeep: number; gives: string }
export const PARK: Record<Exclude<ParkKind, "factory">, { name: string; line: string; levels: ParkLevel[] }> = {
  hq: { name: "Headquarters", line: "Your chiefs sit here", levels: [
    { name: "Rented office", cost: 0, upkeep: 4_000, gives: "2 chiefs · 4 products" },
    { name: "Office block", cost: 450_000, upkeep: 14_000, gives: "3 chiefs · 8 products" },
    { name: "Head office", cost: 1_800_000, upkeep: 38_000, gives: "4 chiefs · 16 products" },
    { name: "Corporate tower", cost: 7_000_000, upkeep: 95_000, gives: "4 chiefs · 40 products" }] },
  warehouse: { name: "Warehouse", line: "Room for stock, cheaper deliveries", levels: [
    { name: "Storage shed", cost: 180_000, upkeep: 5_000, gives: "+$700k of stock · freight −15%" },
    { name: "Distribution hub", cost: 750_000, upkeep: 16_000, gives: "+$2.5M of stock · freight −35%" },
    { name: "Automated hub", cost: 2_800_000, upkeep: 40_000, gives: "+$9M of stock · freight −50%" }] },
  lab: { name: "Research lab", line: "Builds know-how, the last points of quality", levels: [
    { name: "Test bench", cost: 220_000, upkeep: 10_000, gives: "1 project at a time" },
    { name: "Research lab", cost: 900_000, upkeep: 28_000, gives: "2 projects, 40% faster" },
    { name: "Innovation center", cost: 3_000_000, upkeep: 70_000, gives: "3 projects, 80% faster" }] },
  studio: { name: "Marketing studio", line: "Every campaign works harder", levels: [
    { name: "Studio", cost: 200_000, upkeep: 9_000, gives: "Campaigns +20%" },
    { name: "Creative agency", cost: 800_000, upkeep: 26_000, gives: "Campaigns +45%" },
    { name: "Media house", cost: 2_600_000, upkeep: 62_000, gives: "Campaigns +75%" }] },
};
export const HQ_CHIEFS = [2, 3, 4, 4];
export const HQ_PRODUCTS = [4, 8, 16, 40];
export const HOUSE_STORAGE = 180_000;
export const WAREHOUSE_STORAGE = [700_000, 2_500_000, 9_000_000];
export const WAREHOUSE_FREIGHT = [.85, .65, .5];
export const LAB_SPEED = [1, 1.4, 1.8];
export const STUDIO_POWER = [1.2, 1.45, 1.75];

// ---------- cities ----------
export type DistrictKind = "downtown" | "oldtown" | "uptown" | "suburb" | "university" | "harbour" | "beach" | "market";
export const DISTRICT_KIND: Record<DistrictKind, { line: string; mix: number[]; rent: number; traffic: number }> = {
  downtown: { line: "Offices and crowds", mix: [.6, 1.4, 2.6, .4, .8, 1, .5, .4], rent: 1.7, traffic: 1.45 },
  oldtown: { line: "Cafés, tourists, charm", mix: [.6, 1.8, 1, .5, 1.1, 1.1, .5, 1.5], rent: 1.25, traffic: 1.2 },
  uptown: { line: "Villas and money", mix: [.2, .7, 1.2, .7, 1.1, 3.6, .1, .9], rent: 1.6, traffic: .95 },
  suburb: { line: "Family homes", mix: [.5, .3, .6, 3, 1.9, .5, .9, 1], rent: .7, traffic: .85 },
  university: { line: "Lecture halls and bars", mix: [4.2, 1.8, .8, .3, .3, .2, .9, .2], rent: .85, traffic: 1.1 },
  harbour: { line: "Working quarter", mix: [.8, .5, .5, 1.4, 1.3, .1, 2.8, 1.1], rent: .6, traffic: .9 },
  beach: { line: "Sun, bars and visitors", mix: [1.3, 2.4, 1.2, .9, .6, 1.4, .5, 1], rent: 1.3, traffic: 1.25 },
  market: { line: "Stalls and deals", mix: [1, .7, .6, 1.5, 1.2, .2, 2.6, 1.3], rent: .75, traffic: 1.15 },
};
export interface District { name: string; kind: DistrictKind; pop: number }
export interface City { id: CityId; name: string; line: string; people: number; entry: number; freight: number; rent: number; districts: District[]; look: "coast" | "north" | "tropical"; seed: number }
/** Districts are laid out three across, two deep: 0 1 2 / 3 4 5. */
export const CITIES: City[] = [
  { id: "aurelia", name: "Aurelia", line: "Your home town by the sea", people: 420_000, entry: 0, freight: .02, rent: 1, look: "coast", seed: 11, districts: [
    { name: "Maple Heights", kind: "suburb", pop: .24 }, { name: "Midtown", kind: "downtown", pop: .16 }, { name: "Belvedere", kind: "uptown", pop: .1 },
    { name: "College Hill", kind: "university", pop: .14 }, { name: "Old Quay", kind: "oldtown", pop: .14 }, { name: "Dockside", kind: "harbour", pop: .22 }] },
  { id: "norhaven", name: "Norhaven", line: "Big, rich, northern capital", people: 760_000, entry: 350_000, freight: .05, rent: 1.45, look: "north", seed: 29, districts: [
    { name: "Kingsfield", kind: "uptown", pop: .14 }, { name: "Steelgate", kind: "downtown", pop: .22 }, { name: "Birchwood", kind: "suburb", pop: .24 },
    { name: "Ironside", kind: "harbour", pop: .16 }, { name: "Cathedral", kind: "oldtown", pop: .12 }, { name: "Polytech", kind: "university", pop: .12 }] },
  { id: "costaverde", name: "Costa Verde", line: "Young, sunny, price-minded", people: 980_000, entry: 500_000, freight: .07, rent: 1.05, look: "tropical", seed: 47, districts: [
    { name: "Mercado", kind: "market", pop: .24 }, { name: "Torres", kind: "downtown", pop: .16 }, { name: "Las Palmas", kind: "suburb", pop: .2 },
    { name: "Universidad", kind: "university", pop: .14 }, { name: "Playa Sol", kind: "beach", pop: .14 }, { name: "Mirador", kind: "uptown", pop: .12 }] },
];
export const city = (id: CityId) => CITIES.find((c) => c.id === id)!;
/** People of each group in each district: SEG_POP[city][district][seg]. */
export const SEG_POP: Record<CityId, number[][]> = Object.fromEntries(CITIES.map((c) => [c.id, c.districts.map((d) => {
  const mix = DISTRICT_KIND[d.kind].mix; const sum = mix.reduce((a, b) => a + b, 0);
  return mix.map((m) => (m / sum) * d.pop * c.people);
})])) as Record<CityId, number[][]>;
export const cityGroup = (c: CityId, seg: number) => SEG_POP[c].reduce((a, d) => a + d[seg], 0);

// ---------- our own shops ----------
export type LotSize = 0 | 1 | 2;
export interface ShopFormat { name: string; fitout: number; rent: number; staff: number; slots: number; pull: number; reach: number }
export const SHOPS: ShopFormat[] = [
  { name: "Boutique", fitout: 45_000, rent: 3_000, staff: 3_000, slots: 3, pull: .5, reach: .14 },
  { name: "Store", fitout: 140_000, rent: 6_600, staff: 6_400, slots: 6, pull: .72, reach: .22 },
  { name: "Flagship", fitout: 650_000, rent: 20_000, staff: 21_000, slots: 14, pull: .92, reach: .55 },
];
/** Lots every district offers: two small, two medium, one large. */
export const LOTS: LotSize[] = [0, 0, 1, 1, 2];
export const lotId = (c: CityId, d: number, i: number) => `${c}-${d}-${i}`;
export const parseLot = (id: string) => { const [c, d, i] = id.split("-"); return { city: c as CityId, district: +d, index: +i, size: LOTS[+i] }; };
export const lotRent = (id: string) => { const l = parseLot(id); const c = city(l.city); return Math.round(SHOPS[l.size].rent * c.rent * DISTRICT_KIND[c.districts[l.district].kind].rent / 100) * 100; };

// ---------- other people's shops ----------
export interface Chain { id: string; name: string; line: string; kind: "mart" | "dept" | "spec" | "online"; color: string; industries?: IndustryId[]; cut: number; reach: number; fee: number; minRep: number; minQuality: number; maxPrice?: number; districts: number[] }
export const CHAINS: Chain[] = [
  { id: "valuemart", name: "ValueMart", line: "Supermarkets everywhere", kind: "mart", color: "#d9402f", cut: .3, reach: .62, fee: 12_000, minRep: 0, minQuality: 0, maxPrice: 1.35, districts: [0, 3, 5] },
  { id: "grandco", name: "Grand & Co", line: "Department store, picky buyers", kind: "dept", color: "#7a2f4b", cut: .4, reach: .66, fee: 30_000, minRep: 38, minQuality: 50, districts: [1, 2] },
  { id: "glow", name: "Glow", line: "Beauty specialist", kind: "spec", color: "#d9688f", industries: ["beauty"], cut: .35, reach: .55, fee: 16_000, minRep: 15, minQuality: 38, districts: [1, 4] },
  { id: "playworld", name: "PlayWorld", line: "Toy specialist", kind: "spec", color: "#f0a020", industries: ["toys"], cut: .35, reach: .55, fee: 16_000, minRep: 15, minQuality: 38, districts: [0, 4] },
  { id: "freshly", name: "Freshly", line: "Good-food grocers", kind: "spec", color: "#5a9a3c", industries: ["food"], cut: .33, reach: .55, fee: 14_000, minRep: 15, minQuality: 38, districts: [1, 4] },
  { id: "stylehouse", name: "StyleHouse", line: "Fashion specialist", kind: "spec", color: "#3b3550", industries: ["fashion"], cut: .37, reach: .55, fee: 18_000, minRep: 15, minQuality: 38, districts: [1, 4] },
  { id: "volt", name: "Volt", line: "Electronics specialist", kind: "spec", color: "#2456c9", industries: ["tech"], cut: .32, reach: .55, fee: 18_000, minRep: 15, minQuality: 38, districts: [1, 3] },
  { id: "bazaar", name: "Bazaar.net", line: "Online marketplace", kind: "online", color: "#ef7d1a", cut: .24, reach: .5, fee: 6_000, minRep: 0, minQuality: 0, districts: [] },
];
export const chain = (id: string) => CHAINS.find((c) => c.id === id)!;
export const chainsFor = (ind: IndustryId) => CHAINS.filter((c) => !c.industries || c.industries.includes(ind));
export const WEB = [
  { name: "No web shop", cost: 0, upkeep: 0, reach: 0 },
  { name: "Simple web shop", cost: 60_000, upkeep: 3_000, reach: .3 },
  { name: "Web shop with next-day delivery", cost: 320_000, upkeep: 12_000, reach: .48 },
  { name: "App and same-day delivery", cost: 1_300_000, upkeep: 36_000, reach: .68 },
];
export const WEB_DELIVERY = .09;

// ---------- marketing ----------
export interface Medium { id: string; name: string; line: string; precise: number; cost: number; aff: number[] }
/** precise = how much of the money reaches only the chosen groups; cost = $ per person fully reached. */
export const MEDIA: Medium[] = [
  { id: "social", name: "Social media", line: "Sharp aim, young crowd", precise: .9, cost: .62, aff: [1.3, 1.2, 1, .8, .45, .5, .7, .15] },
  { id: "influencer", name: "Influencers", line: "Trend lovers follow them", precise: .8, cost: .7, aff: [1.2, 1.5, .8, .6, .2, .5, .4, .05] },
  { id: "tv", name: "Television", line: "Everybody at once", precise: .25, cost: .34, aff: [.4, .4, .6, 1.1, 1.3, .7, 1.2, 1.4] },
  { id: "street", name: "Billboards", line: "City people, all kinds", precise: .4, cost: .45, aff: [.9, 1, 1.2, .8, .8, .8, .8, .6] },
  { id: "press", name: "Magazines", line: "Older and wealthier", precise: .75, cost: .7, aff: [.2, .7, .8, .6, 1, 1.5, .3, 1.2] },
  { id: "promo", name: "In-store offers", line: "Bargain hunters notice", precise: .6, cost: .55, aff: [.8, .4, .5, 1.2, 1, .3, 1.5, 1] },
];
export const medium = (id: string) => MEDIA.find((m) => m.id === id)!;

// ---------- rivals ----------
export interface RivalSeed { id: string; name: string; industry: IndustryId; color: string; position: string; quality: number; price: number; design: number[]; know: number }
export const RIVALS: RivalSeed[] = [
  { id: "lumiere", name: "Lumière", industry: "beauty", color: "#5a3a6e", position: "luxury", quality: 66, price: 1.5, design: [.35, .1, .5, .05], know: .7 },
  { id: "dermadaily", name: "Derma Daily", industry: "beauty", color: "#4aa3c7", position: "everyday", quality: 47, price: 1, design: [.4, .15, .1, .35], know: .72 },
  { id: "fern", name: "Fern & Co", industry: "beauty", color: "#6fa35a", position: "care", quality: 42, price: .92, design: [.15, .5, .1, .25], know: .45 },
  { id: "bigtop", name: "Big Top Toys", industry: "toys", color: "#d9402f", position: "everyday", quality: 46, price: 1, design: [.5, .15, .25, .1], know: .78 },
  { id: "brightmind", name: "Bright Minds", industry: "toys", color: "#2f8fbf", position: "premium", quality: 58, price: 1.3, design: [.15, .5, .25, .1], know: .5 },
  { id: "zapco", name: "Zapco", industry: "toys", color: "#7a57c2", position: "young", quality: 36, price: .8, design: [.45, 0, .05, .5], know: .55 },
  { id: "crunchco", name: "Crunch Co", industry: "food", color: "#e0a020", position: "everyday", quality: 44, price: .98, design: [.5, .05, .2, .25], know: .85 },
  { id: "greenfield", name: "Greenfield", industry: "food", color: "#5a9a3c", position: "care", quality: 55, price: 1.28, design: [.25, .55, .1, .1], know: .5 },
  { id: "pennywise", name: "Penny's", industry: "food", color: "#c9523f", position: "value", quality: 30, price: .7, design: [.45, .05, .4, .1], know: .65 },
  { id: "maisonvert", name: "Maison Vert", industry: "fashion", color: "#1f4a3f", position: "luxury", quality: 68, price: 1.6, design: [.35, .05, .1, .5], know: .6 },
  { id: "loopwear", name: "Loop", industry: "fashion", color: "#e2557b", position: "young", quality: 38, price: .75, design: [.6, .25, .05, .1], know: .75 },
  { id: "northtrail", name: "Northtrail", industry: "fashion", color: "#8c6239", position: "everyday", quality: 52, price: 1.08, design: [.1, .4, .45, .05], know: .55 },
  { id: "orbit", name: "Orbit", industry: "tech", color: "#2b3a4a", position: "premium", quality: 66, price: 1.42, design: [.3, .5, .1, .1], know: .8 },
  { id: "kanto", name: "Kanto", industry: "tech", color: "#2f6fd0", position: "everyday", quality: 50, price: 1, design: [.35, .1, .2, .35], know: .72 },
  { id: "budgetron", name: "Budgetron", industry: "tech", color: "#e8912d", position: "value", quality: 32, price: .66, design: [.4, .05, .25, .3], know: .45 },
];

// ---------- people ----------
export type ChiefRole = "cfo" | "cmo" | "coo" | "cto";
export type Role = "factory" | ChiefRole;
export const ROLES: Record<Role, { name: string; line: string }> = {
  factory: { name: "Factory director", line: "Runs one factory: quality and cost" },
  cfo: { name: "Finance chief", line: "Cheaper loans, better share price" },
  cmo: { name: "Marketing chief", line: "Stronger campaigns" },
  coo: { name: "Operations chief", line: "Cheaper freight and running costs" },
  cto: { name: "Research chief", line: "Faster know-how" },
};
export const CHIEFS: ChiefRole[] = ["cmo", "coo", "cfo", "cto"];
export const TRAITS: Record<string, { name: string; line: string }> = {
  perfectionist: { name: "Perfectionist", line: "+5 quality, 10% slower" },
  costhawk: { name: "Cost hawk", line: "Costs 6% lower" },
  pacesetter: { name: "Pace-setter", line: "15% more output" },
  mentor: { name: "Fast learner", line: "Improves twice as fast" },
  loyal: { name: "Loyal", line: "Salary 20% lower" },
};
export const FIRST = ["Ada", "Bruno", "Carla", "Dario", "Elena", "Felix", "Greta", "Hugo", "Irene", "Jonas", "Kaya", "Leo", "Marta", "Nils", "Olga", "Pablo", "Quinn", "Rosa", "Sami", "Tessa", "Uma", "Viktor", "Wanda", "Xavi", "Yara", "Zeno", "Amir", "Bea", "Chen", "Dana"];
export const LAST = ["Alder", "Brandt", "Castro", "Duval", "Engel", "Ferrer", "Gallo", "Holm", "Ivers", "Jansen", "Keller", "Lindt", "Moreau", "Navas", "Okoro", "Petit", "Quist", "Rossi", "Sato", "Torres", "Ueda", "Varga", "Weiss", "Yilmaz", "Zapata", "Nair", "Mbeki", "Larsen"];
