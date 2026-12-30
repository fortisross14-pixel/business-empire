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
  { id: "beauty", name: "Beauty", line: "Good ones win regulars, bad ones lose them", color: "#d9688f", needs: ["Results", "Natural", "Glamour", "Gentle"], prefs: [
    [.35, .15, .3, .2], [.2, .25, .45, .1], [.45, .25, .2, .1], [.15, .3, .05, .5], [.4, .25, .1, .25], [.4, .1, .45, .05], [.4, .1, .15, .35], [.3, .2, .05, .45]] },
  { id: "toys", name: "Toys", line: "Christmas makes the year", color: "#e8912d", needs: ["Fun", "Learning", "Safety", "Collectible"], prefs: [
    [.4, .05, .05, .5], [.35, .1, .05, .5], [.35, .3, .1, .25], [.3, .25, .4, .05], [.3, .35, .25, .1], [.15, .45, .15, .25], [.6, .1, .25, .05], [.25, .35, .35, .05]] },
  { id: "food", name: "Food", line: "It goes off, so watch your stock", color: "#c9523f", needs: ["Taste", "Healthy", "Easy", "Treat"], prefs: [
    [.4, .05, .3, .25], [.35, .3, .1, .25], [.2, .4, .35, .05], [.25, .35, .3, .1], [.45, .3, .1, .15], [.4, .25, .05, .3], [.55, .05, .25, .15], [.4, .4, .1, .1]] },
  { id: "fashion", name: "Fashion", line: "A new collection every season", color: "#8a63c9", needs: ["Style", "Comfort", "Durable", "Status"], prefs: [
    [.5, .25, .1, .15], [.55, .05, .05, .35], [.35, .25, .15, .25], [.1, .4, .45, .05], [.15, .4, .4, .05], [.3, .1, .1, .5], [.15, .3, .5, .05], [.05, .55, .35, .05]] },
  { id: "tech", name: "Electronics", line: "Faults come back as repairs", color: "#3d6fd9", needs: ["Power", "Design", "Easy to use", "Reliable"], prefs: [
    [.45, .25, .1, .2], [.25, .55, .1, .1], [.4, .25, .15, .2], [.1, .1, .4, .4], [.15, .1, .35, .4], [.3, .45, .1, .15], [.3, .05, .2, .45], [.05, .05, .55, .35]] },
];
export const industryOf = (id: IndustryId) => INDUSTRIES.find((i) => i.id === id)!;

export interface Category { id: string; industry: IndustryId; name: string; price: number; cost: number; spend: number; aff: number[]; xmas?: number; summer?: number; /** 1 simple, 2 skilled, 3 expert: how hard it is to develop */ tier?: 2 | 3 }
/** price = what shoppers usually pay for the regular size; cost = making one with good materials; spend = $ per person per month. */
export const CATEGORIES: Category[] = [
  { id: "cleanser", industry: "beauty", name: "Face cleanser", price: 14, cost: 3.4, spend: 2.81, aff: [1.2, 1.1, 1.1, 1, 1, .9, .9, .8] },
  { id: "moisturizer", industry: "beauty", name: "Moisturizer", price: 28, cost: 6.4, spend: 3.29, aff: [.7, .9, 1.1, .9, 1.2, 1.2, .7, 1.4] },
  { id: "sunscreen", industry: "beauty", name: "Sunscreen", price: 18, cost: 4.4, spend: 2.44, aff: [.9, 1, 1, 1.5, 1, 1, .7, 1], summer: .6 },
  { id: "serum", industry: "beauty", name: "Face serum", price: 48, cost: 10.1, spend: 2.93, aff: [.5, 1.3, 1.2, .6, 1.1, 1.6, .4, 1], tier: 2 },
  { id: "shampoo", industry: "beauty", name: "Shampoo", price: 9, cost: 2.2, spend: 3.05, aff: [1.1, 1, 1, 1.3, 1, .8, 1.1, .9] },
  { id: "facemask", industry: "beauty", name: "Sheet masks", price: 6, cost: 1.5, spend: 2.2, aff: [1.5, 1.7, 1.2, .7, .6, .8, .8, .4] },
  { id: "lipstick", industry: "beauty", name: "Lipstick", price: 22, cost: 4.7, spend: 2.7, aff: [1.2, 1.6, 1.2, .7, .9, 1.1, .7, .7], xmas: .3, tier: 2 },
  { id: "perfume", industry: "beauty", name: "Perfume", price: 75, cost: 15.8, spend: 3.2, aff: [.6, 1.3, 1.2, .7, 1, 2, .3, 1], xmas: 1.1, tier: 3 },
  { id: "plush", industry: "toys", name: "Plush toy", price: 22, cost: 5.5, spend: 2.32, aff: [.8, .9, .7, 1.9, .9, .9, 1, 1.1], xmas: .9 },
  { id: "boardgame", industry: "toys", name: "Board game", price: 32, cost: 8, spend: 2.44, aff: [1.2, 1.2, 1.3, 1.2, 1, .9, .7, .7], xmas: 1 },
  { id: "actionfig", industry: "toys", name: "Action figure", price: 18, cost: 4.4, spend: 2.44, aff: [1.2, 1.3, .8, 1.6, .7, .6, 1, .5], xmas: 1 },
  { id: "buildingset", industry: "toys", name: "Building set", price: 45, cost: 11.8, spend: 2.81, aff: [.8, 1, 1.1, 1.7, 1, 1.2, .6, .8], xmas: 1.1, tier: 2 },
  { id: "puzzle", industry: "toys", name: "Jigsaw puzzle", price: 16, cost: 3.9, spend: 2, aff: [.6, .6, .7, 1.4, 1.3, .8, 1, 1.7], xmas: .8 },
  { id: "craftkit", industry: "toys", name: "Craft kit", price: 20, cost: 4.9, spend: 2.1, aff: [1, 1.1, .8, 1.7, 1, .8, .8, 1], xmas: .6 },
  { id: "doll", industry: "toys", name: "Doll", price: 28, cost: 7, spend: 2.4, aff: [.5, .8, .7, 2, 1, 1, 1, 1], xmas: 1, tier: 2 },
  { id: "rccar", industry: "toys", name: "Remote-control car", price: 60, cost: 16.4, spend: 2.7, aff: [1.2, 1.1, 1.2, 1.6, 1, 1.1, .7, .5], xmas: 1.2, tier: 3 },
  { id: "chips", industry: "food", name: "Chips", price: 3.5, cost: 1.106, spend: 3.66, aff: [1.6, 1.1, .9, 1.2, .9, .5, 1.3, .5] },
  { id: "cereal", industry: "food", name: "Breakfast cereal", price: 5, cost: 1.596, spend: 3.42, aff: [1.1, .8, .9, 1.7, 1, .7, 1.1, .8] },
  { id: "cookies", industry: "food", name: "Cookies", price: 4.2, cost: 1.254, spend: 3.29, aff: [1.1, .9, .9, 1.4, 1, .8, 1.1, 1.1], xmas: .4 },
  { id: "readymeal", industry: "food", name: "Ready meal", price: 8, cost: 2.85, spend: 4.15, aff: [1.3, 1, 1.7, .9, .8, .8, 1, .9], tier: 2 },
  { id: "chocolate", industry: "food", name: "Chocolate", price: 3.8, cost: 1.14, spend: 3.4, aff: [1.1, 1.1, 1, 1.1, 1.1, 1.1, .8, 1.1], xmas: .8 },
  { id: "juice", industry: "food", name: "Fruit juice", price: 4.5, cost: 1.482, spend: 3.3, aff: [1, 1.1, 1.2, 1.6, 1, .9, .7, .8], summer: .5 },
  { id: "coffee", industry: "food", name: "Coffee", price: 9, cost: 2.736, spend: 3.8, aff: [.9, 1.3, 1.7, 1, 1.2, 1.2, .8, 1.1], tier: 2 },
  { id: "icecream", industry: "food", name: "Ice cream", price: 6.5, cost: 2.166, spend: 3.2, aff: [1.3, 1.2, 1, 1.5, 1, .9, 1, .8], summer: 1.1, tier: 2 },
  { id: "tshirt", industry: "fashion", name: "T-shirt", price: 24, cost: 5.7, spend: 3.17, aff: [1.4, 1.4, 1, 1.1, .8, .8, 1.1, .6], summer: .4 },
  { id: "denim", industry: "fashion", name: "Jeans", price: 70, cost: 16.8, spend: 3.17, aff: [1.3, 1.4, 1.1, 1, 1, .9, .8, .5] },
  { id: "activewear", industry: "fashion", name: "Activewear", price: 55, cost: 12.6, spend: 2.93, aff: [1.2, 1.4, 1.6, .9, .8, 1.1, .5, .4] },
  { id: "handbag", industry: "fashion", name: "Handbag", price: 180, cost: 38.6, spend: 2.93, aff: [.4, 1.4, 1.3, .6, 1, 2.2, .2, .8], xmas: .5, tier: 2 },
  { id: "cap", industry: "fashion", name: "Cap", price: 22, cost: 4.9, spend: 2.1, aff: [1.8, 1.5, .8, 1, .8, .6, 1, .5], summer: .5 },
  { id: "sunglasses", industry: "fashion", name: "Sunglasses", price: 85, cost: 17.5, spend: 2.5, aff: [1, 1.6, 1.3, .8, .9, 1.7, .4, .7], summer: .9, tier: 2 },
  { id: "sneakers", industry: "fashion", name: "Sneakers", price: 95, cost: 23, spend: 3.5, aff: [1.7, 1.6, 1.3, 1.1, .8, .9, .7, .3], tier: 2 },
  { id: "jacket", industry: "fashion", name: "Winter jacket", price: 140, cost: 33, spend: 3, aff: [.9, 1.2, 1.3, 1, 1.1, 1.5, .5, .9], xmas: .7, tier: 3 },
  { id: "earbuds", industry: "tech", name: "Earbuds", price: 90, cost: 25.55, spend: 3.29, aff: [1.7, 1.4, 1.4, .8, .7, .9, .8, .3], xmas: .5 },
  { id: "headphones", industry: "tech", name: "Headphones", price: 140, cost: 39.14, spend: 3.05, aff: [1.4, 1.4, 1.4, .7, .8, 1.3, .5, .4], xmas: .5 },
  { id: "smartwatch", industry: "tech", name: "Smartwatch", price: 220, cost: 63.84, spend: 3.54, aff: [.7, 1.2, 1.7, .9, 1, 1.4, .3, .9], xmas: .5, tier: 2 },
  { id: "smartspeaker", industry: "tech", name: "Smart speaker", price: 110, cost: 31.92, spend: 2.93, aff: [.7, 1, 1.3, 1.4, 1.1, 1.2, .6, .8], xmas: .7, tier: 2 },
  { id: "gamepad", industry: "tech", name: "Game controller", price: 60, cost: 16.53, spend: 2.7, aff: [2, 1.5, 1.2, 1.2, .5, .7, .9, .1], xmas: .9 },
  { id: "tablet", industry: "tech", name: "Tablet", price: 340, cost: 100.7, spend: 3.4, aff: [1, 1, 1.2, 1.5, 1.1, 1.2, .5, 1], xmas: .7, tier: 2 },
  { id: "camera", industry: "tech", name: "Camera", price: 390, cost: 112.1, spend: 2.8, aff: [.7, 1.7, 1.3, .9, 1, 1.7, .2, .7], xmas: .5, summer: .3, tier: 3 },
  { id: "smartphone", industry: "tech", name: "Smartphone", price: 480, cost: 142.5, spend: 5.2, aff: [1.4, 1.5, 1.5, 1, .9, 1.4, .6, .6], xmas: .5, tier: 3 },
];
export const cat = (id: string) => CATEGORIES.find((c) => c.id === id)!;

// ---------- making a product your own ----------
/** Three sizes of the same thing. price and cost are compared with the regular one. */
export interface Format { name: Record<IndustryId, string>; price: number; cost: number; fit: number[] }
export const FORMATS: Format[] = [
  { name: { beauty: "Travel size", toys: "Mini", food: "Single pack", fashion: "Basic cut", tech: "Lite" }, price: .6, cost: .64, fit: [.24, .08, .1, -.25, -.12, -.12, .16, 0] },
  { name: { beauty: "Regular", toys: "Regular", food: "Regular", fashion: "Regular", tech: "Standard" }, price: 1, cost: 1, fit: [0, 0, 0, 0, 0, 0, 0, 0] },
  { name: { beauty: "Family size", toys: "Deluxe", food: "Family pack", fashion: "Tailored", tech: "Pro" }, price: 1.5, cost: 1.4, fit: [-.22, -.04, .04, .24, .12, .16, -.08, -.06] },
];
/** How it looks on the shelf. base is the color of the body or the wrapping. */
export interface Style { id: string; name: string; line: string; base: string; cost: number; fit: number[] }
export const STYLES: Style[] = [
  { id: "clean", name: "Clean", line: "Plain and simple", base: "#fbf8f1", cost: 1, fit: [0, 0, .08, 0, .05, 0, 0, .08] },
  { id: "playful", name: "Playful", line: "Bright and cheerful", base: "#ffd76a", cost: 1.01, fit: [.18, .1, -.06, .16, -.1, -.2, .05, -.14] },
  { id: "natural", name: "Natural", line: "Paper, wood and kraft", base: "#d9b98a", cost: 1.04, fit: [.04, .14, .08, .12, .06, 0, -.1, .06] },
  { id: "elegant", name: "Elegant", line: "Dark, heavy, expensive", base: "#2c2f38", cost: 1.08, fit: [-.12, .1, .12, -.12, .04, .24, -.2, 0] },
];
export const styleOf = (id: string) => STYLES.find((x) => x.id === id) ?? STYLES[0];
/** Something special about it. know = know-how needed before it can be used. */
export interface Extra { id: string; name: string; line: string; cost: number; know: number; fit: number[] }
export const EXTRAS: Record<IndustryId, Extra[]> = {
  beauty: [
    { id: "vegan", name: "Vegan formula", line: "Nothing from animals", cost: .05, know: 0, fit: [.14, .24, .12, .06, -.02, .04, -.04, -.04] },
    { id: "noscent", name: "Fragrance free", line: "For sensitive skin", cost: .02, know: 0, fit: [-.04, -.08, .04, .2, .1, 0, .04, .22] },
    { id: "refill", name: "Refill packs", line: "Less waste, less money", cost: .04, know: 8, fit: [.18, .12, .16, .1, .08, 0, .1, .02] },
    { id: "tested", name: "Tested by doctors", line: "A seal they trust", cost: .1, know: 15, fit: [-.02, .04, .16, .22, .2, .16, 0, .28] },
    { id: "shimmer", name: "Gold shimmer", line: "Made to be seen", cost: .12, know: 15, fit: [.1, .24, .04, -.1, -.04, .26, -.1, -.08] },
    { id: "fast", name: "Works overnight", line: "Results by morning", cost: .15, know: 35, fit: [.12, .22, .32, .12, .24, .3, .06, .16] }],
  toys: [
    { id: "wash", name: "Easy to clean", line: "Parents will thank you", cost: .02, know: 0, fit: [-.04, -.06, 0, .24, .16, .04, .08, .16] },
    { id: "cards", name: "Collector cards", line: "One in every box", cost: .04, know: 0, fit: [.24, .24, .06, .06, -.04, .04, .12, -.1] },
    { id: "wood", name: "Real wood", line: "Lasts for years", cost: .12, know: 8, fit: [-.06, .1, .14, .2, .16, .24, -.12, .2] },
    { id: "lights", name: "Lights and sound", line: "Press the button", cost: .1, know: 15, fit: [.14, .08, 0, .14, .06, 0, .22, -.02] },
    { id: "app", name: "Works with an app", line: "Levels, scores, friends", cost: .12, know: 25, fit: [.28, .2, .2, .1, -.02, .12, .02, -.16] },
    { id: "film", name: "Heroes from a film", line: "Everyone knows them", cost: .2, know: 35, fit: [.24, .28, .1, .32, .14, .1, .22, .02] }],
  food: [
    { id: "lesssugar", name: "Less sugar", line: "Half of the usual", cost: .02, know: 0, fit: [-.04, .1, .2, .22, .1, .1, -.06, .2] },
    { id: "spicy", name: "Bold flavour", line: "Not for everyone", cost: .02, know: 0, fit: [.26, .22, .08, -.12, -.04, .04, .12, -.2] },
    { id: "local", name: "From local farms", line: "Names on the packet", cost: .08, know: 8, fit: [0, .12, .14, .14, .24, .22, -.1, .22] },
    { id: "organic", name: "Organic", line: "With the certificate", cost: .12, know: 15, fit: [.04, .22, .24, .22, .1, .28, -.14, .1] },
    { id: "protein", name: "Extra protein", line: "For busy, sporty people", cost: .08, know: 20, fit: [.22, .22, .28, .04, 0, .08, .02, -.04] },
    { id: "chef", name: "Recipe by a chef", line: "A famous signature", cost: .16, know: 35, fit: [.06, .24, .24, .12, .22, .34, 0, .2] }],
  fashion: [
    { id: "pockets", name: "Clever pockets", line: "Room for everything", cost: .03, know: 0, fit: [.1, -.02, .12, .22, .14, 0, .12, .18] },
    { id: "logo", name: "Big logo", line: "Seen from across the street", cost: .01, know: 0, fit: [.24, .16, -.04, -.04, -.1, .06, .16, -.16] },
    { id: "recycled", name: "Recycled cloth", line: "Bottles, reborn", cost: .06, know: 8, fit: [.18, .22, .16, .14, .04, .06, -.08, .02] },
    { id: "sizes", name: "Every size", line: "XS to 5XL", cost: .06, know: 12, fit: [.12, .12, .1, .16, .2, .04, .18, .22] },
    { id: "limited", name: "Limited run", line: "Numbered, then gone", cost: .12, know: 20, fit: [.1, .32, .12, -.1, -.06, .32, -.16, -.08] },
    { id: "smart", name: "Weatherproof", line: "Dry in any rain", cost: .15, know: 35, fit: [.1, .18, .28, .28, .26, .2, .08, .22] }],
  tech: [
    { id: "case", name: "Case included", line: "Ready out of the box", cost: .03, know: 0, fit: [.16, .06, .04, .18, .14, 0, .16, .12] },
    { id: "colors", name: "Six colors", line: "One that suits you", cost: .02, know: 0, fit: [.18, .22, .04, .1, -.02, .02, .06, -.06] },
    { id: "bigkeys", name: "Extra simple mode", line: "Large text, few buttons", cost: .03, know: 10, fit: [-.16, -.12, -.04, .1, .16, 0, .06, .36] },
    { id: "battery", name: "Two-day battery", line: "Forget the charger", cost: .1, know: 15, fit: [.24, .16, .28, .14, .16, .14, .12, .16] },
    { id: "metal", name: "Metal body", line: "Cool to the touch", cost: .14, know: 20, fit: [.02, .24, .18, 0, .06, .34, -.14, .02] },
    { id: "ai", name: "Learns your habits", line: "Smarter every week", cost: .16, know: 35, fit: [.24, .32, .34, .12, .1, .28, 0, .02] }],
};
export const extrasOf = (ids: string[], ind: IndustryId) => EXTRAS[ind].filter((x) => ids.includes(x.id));
/** How long and how carefully it is developed before anybody can make it. */
export const EFFORT = [
  { name: "Quick", line: "First idea, straight to market", days: 15, cost: 12_000, quality: -5 },
  { name: "Careful", line: "Test it, fix it", days: 35, cost: 25_000, quality: 0 },
  { name: "Perfect", line: "Test it until nobody complains", days: 75, cost: 55_000, quality: 6 },
];
/** What shoppers usually pay for this size of this thing. */
export const usualPrice = (catId: string, format: number) => cat(catId).price * FORMATS[format].price;
export interface Shape { cat: string; format: number; style: string; extras: string[]; model?: number }
/** Five versions of the same thing. The first is the plain one, the others win some groups and lose others. The order is the order of the pictures. */
export interface Model { name: string; cost: number; fit: number[] }
const v = (name: string, cost: number, ...fit: number[]): Model => ({ name, cost, fit });
export const MODELS: Record<string, Model[]> = {
  cleanser: [v("Foaming wash", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Cream cleanser", 1.02, -.12, -.06, 0, .06, .14, .04, -.04, .18), v("Cleansing oil", 1.08, -.08, .18, .1, -.12, -.02, .16, -.16, -.06), v("Micellar water", .98, .16, .06, .14, -.04, -.06, -.1, .1, -.12), v("Clay scrub", 1.04, .18, .16, 0, -.06, -.06, .02, -.04, -.2)],
  moisturizer: [v("Day cream", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Night cream", 1.1, -.2, -.04, .06, -.08, .12, .2, -.16, .12), v("Gel cream", 1.02, .18, .14, .12, -.06, -.1, -.02, -.02, -.18), v("Body lotion", .94, .04, -.08, -.04, .18, .08, -.16, .16, .04), v("Hand cream", .92, -.1, -.1, .04, .04, .14, -.04, .08, .18)],
  sunscreen: [v("Sun milk", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Sun spray", 1.05, .14, .1, .1, .06, -.08, -.02, -.08, -.16), v("Sun stick", 1.03, .16, .18, .08, -.04, -.12, 0, -.08, -.16), v("Kids' sun cream", 1.02, -.16, -.2, -.1, .3, -.02, -.08, .06, .04), v("Tinted sun fluid", 1.12, -.08, .16, .12, -.18, .02, .22, -.2, -.02)],
  serum: [v("Vitamin serum", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Hydrating serum", .97, .14, .06, .06, .06, -.04, -.12, .08, -.06), v("Firming ampoules", 1.14, -.24, -.06, 0, -.12, .16, .22, -.2, .16), v("Eye serum", 1.06, -.18, .02, .16, -.04, .1, .1, -.14, .06), v("Night oil", 1.05, -.06, .18, .06, -.08, .02, .14, -.16, -.04)],
  shampoo: [v("Everyday shampoo", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Shampoo bar", .96, .16, .2, .06, .02, -.12, -.06, -.04, -.18), v("Repair set", 1.12, -.16, .06, .08, -.06, .1, .18, -.18, .04), v("Herbal shampoo", 1.03, -.04, .08, .02, .1, .1, 0, -.12, .06), v("Dry shampoo", 1.02, .2, .14, .18, -.08, -.12, -.02, -.06, -.2)],
  facemask: [v("Sheet mask", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Clay mask", 1.02, .1, .08, -.02, .02, .06, -.02, .02, -.1), v("Sleeping mask", 1.08, -.1, .08, .18, -.06, .02, .14, -.16, -.02), v("Eye patches", 1.1, -.04, .16, .16, -.12, -.02, .16, -.18, -.06), v("Peel-off mask", .95, .22, .12, -.06, .02, -.12, -.16, .12, -.18)],
  lipstick: [v("Classic lipstick", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Liquid lipstick", 1.03, .1, .2, .1, -.08, -.1, .04, -.06, -.18), v("Lip gloss", .97, .22, .16, -.04, .02, -.12, -.1, .06, -.18), v("Lip balm", .88, .06, -.12, -.02, .18, .08, -.18, .14, .16), v("Lip palette", 1.14, .02, .2, .02, -.1, -.06, .16, -.18, -.12)],
  perfume: [v("Eau de parfum", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Fresh cologne", .96, .1, .02, .14, .04, -.02, -.1, .04, -.04), v("Flower perfume", 1.05, -.1, 0, -.06, .02, .12, .1, -.1, .18), v("Travel spray", .92, .2, .1, .14, -.06, -.12, -.14, .1, -.14), v("Gift set", 1.14, -.18, -.06, -.04, .1, .14, .16, -.14, .08)],
  plush: [v("Teddy bear", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Bunny", 1, -.08, -.02, -.02, .1, .04, 0, -.04, .08), v("Dinosaur", 1.02, .12, .02, .04, .12, -.08, -.06, .02, -.14), v("Unicorn", 1.03, .08, .14, -.08, .12, -.1, .02, -.04, -.08), v("Sloth", 1.02, .2, .18, .1, -.08, -.1, -.02, -.04, -.14)],
  boardgame: [v("Family game", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Strategy game", 1.1, .12, .1, .18, -.16, .02, .12, -.18, -.1), v("Party cards", .82, .24, .16, .04, -.12, -.1, -.14, .14, -.2), v("Detective game", 1.04, .06, .06, .14, -.1, .1, .04, -.08, .04), v("First game", .98, -.24, -.2, -.12, .3, .02, -.02, .06, .08)],
  actionfig: [v("Space hero", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Robot", 1.04, .06, .04, .08, .04, -.04, .02, -.1, -.06), v("Knight", 1.02, -.1, -.08, -.04, .16, .08, .04, -.02, .06), v("Ninja", .98, .18, .14, .04, .04, -.12, -.12, .06, -.18), v("Monster", .94, .04, .1, -.1, .18, -.06, -.14, .12, -.08)],
  buildingset: [v("City house", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Spaceship", 1.06, .18, .16, .12, .02, -.1, -.02, -.08, -.16), v("Castle", 1.1, -.1, -.06, -.02, .14, .08, .1, -.16, .06), v("Race car", .92, .12, .08, .08, .06, -.08, -.12, .12, -.16), v("Marble run", .98, -.12, -.1, -.06, .22, .06, 0, .02, .08)],
  puzzle: [v("Landscape", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Animal puzzle", .9, -.2, -.16, -.14, .28, -.04, -.1, .12, -.06), v("World map", 1.04, .12, .02, .12, .06, .06, .06, -.12, -.04), v("3D puzzle", 1.14, .18, .2, .14, .02, -.1, .12, -.2, -.2), v("Floor puzzle", .94, -.22, -.2, -.14, .3, -.06, -.08, .1, 0)],
  craftkit: [v("Bead kit", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Pottery kit", 1.14, -.06, .16, .18, -.12, .06, .16, -.2, -.02), v("Painting set", 1.02, .06, .02, 0, -.06, .1, .04, -.08, .14), v("Candle kit", 1.05, .06, .2, .16, -.18, .06, .1, -.14, -.02), v("Sewing kit", .96, -.12, -.06, -.08, .04, .16, -.02, .04, .2)],
  doll: [v("Fashion doll", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Baby doll", 1.04, -.2, -.18, -.12, .2, .08, 0, .02, .1), v("Rag doll", .96, -.12, .04, .06, .1, .1, .02, -.04, .16), v("House dolls", .92, -.16, -.04, .08, .18, .04, -.02, .1, .04), v("Doctor doll", 1.03, .04, .04, .14, .12, -.02, .04, -.08, -.06)],
  rccar: [v("Racer", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Monster truck", 1.04, .04, .02, -.08, .18, -.02, -.08, .06, -.12), v("Beach buggy", .96, .14, .1, .02, .06, -.08, -.12, .08, -.14), v("Drone", 1.14, .16, .24, .2, -.16, -.06, .16, -.22, -.2), v("Speedboat", 1.05, -.1, -.04, .02, .08, .12, .12, -.12, .1)],
  chips: [v("Salted", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Ridged paprika", 1.02, .12, .04, 0, .06, -.04, -.1, .02, -.12), v("Tortilla chips", 1.03, .14, .14, .1, .02, -.06, -.02, -.06, -.18), v("Vegetable chips", 1.13, -.12, .2, .2, .04, .04, .2, -.24, -.02), v("Popcorn", .9, .08, .06, -.06, .16, 0, -.12, .12, -.04)],
  cereal: [v("Corn flakes", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Honey rings", 1.02, .08, -.02, -.04, .18, -.04, -.12, .02, -.08), v("Chocolate balls", 1.04, .16, .04, -.08, .16, -.14, -.16, .04, -.22), v("Fruit muesli", 1.12, -.12, .16, .22, -.06, .1, .2, -.22, .08), v("Porridge", .9, -.06, .04, .1, .06, .06, -.1, .12, .16)],
  cookies: [v("Chocolate chip", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Butter cookies", 1.04, -.16, -.12, -.08, .04, .14, .06, -.04, .22), v("Sandwich cookies", .94, .18, .02, -.04, .14, -.08, -.18, .12, -.12), v("Oat cookies", 1.02, -.06, .1, .18, .04, .08, .04, -.1, .08), v("Macarons", 1.14, -.06, .24, .14, -.16, -.02, .24, -.24, -.02)],
  readymeal: [v("Curry bowl", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Pizza", .96, .18, 0, -.04, .2, -.04, -.18, .1, -.18), v("Lasagne", 1.04, -.1, -.12, -.04, .12, .14, -.02, 0, .14), v("Noodle cup", .82, .28, .06, .02, -.12, -.18, -.24, .24, -.2), v("Salad bowl", 1.08, -.12, .18, .24, -.1, .02, .18, -.2, -.02)],
  chocolate: [v("Milk chocolate", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Dark chocolate", 1.05, -.12, .06, .14, -.18, .1, .18, -.12, .1), v("Pralines", 1.14, -.18, -.06, -.02, -.06, .16, .2, -.2, .18), v("Caramel bar", .92, .2, .02, .04, .1, -.08, -.18, .14, -.14), v("Truffles", 1.12, -.12, .14, .1, -.14, .06, .24, -.22, .04)],
  juice: [v("Orange", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Apple", .94, 0, -.08, -.04, .14, .04, -.1, .1, .04), v("Berry smoothie", 1.12, .1, .2, .18, -.02, -.1, .12, -.2, -.14), v("Green juice", 1.14, -.06, .24, .22, -.16, -.06, .2, -.24, -.1), v("Lemonade", .9, .2, .08, -.02, .08, -.08, -.16, .12, -.12)],
  coffee: [v("Coffee beans", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Ground coffee", .94, -.04, -.14, -.06, .04, .1, -.06, .08, .12), v("Capsules", 1.12, -.12, .06, .18, .04, .08, .16, -.2, -.02), v("Instant coffee", .86, .16, -.18, -.08, .02, .02, -.24, .22, .14), v("Iced coffee", 1.04, .24, .22, .12, -.08, -.16, -.04, -.06, -.24)],
  icecream: [v("Family tub", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Ice cream cones", .96, .1, .04, -.02, .1, -.02, -.1, .06, -.04), v("Ice cream bar", 1.05, .08, .14, .16, -.12, .02, .12, -.12, -.04), v("Fruit ice", .9, .12, .1, .02, .12, -.1, -.14, .1, -.12), v("Sundae cup", 1.08, .12, .16, .04, -.06, -.04, .08, -.14, .04)],
  tshirt: [v("Plain", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Print", 1.04, .2, .18, -.04, .02, -.12, -.12, .02, -.2), v("Striped tee", 1.02, -.02, .1, .08, .04, .06, .04, -.06, 0), v("Polo", 1.1, -.18, -.12, .1, -.04, .16, .16, -.1, .16), v("Long sleeve", 1.06, -.06, -.04, .02, .06, .1, 0, -.04, .12)],
  denim: [v("Slim", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Baggy", 1.02, .22, .22, -.04, .02, -.14, -.12, .02, -.2), v("Flared jeans", 1.04, .06, .24, .06, -.1, .02, .06, -.12, -.06), v("Denim shorts", .84, .2, .12, 0, .04, -.1, -.14, .14, -.22), v("Denim jacket", 1.12, .08, .16, .08, -.08, .02, .06, -.16, -.1)],
  activewear: [v("Leggings and top", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Running set", .96, .02, -.06, .1, .02, .06, -.04, .06, -.02), v("Tracksuit", 1.02, .16, .06, -.12, .08, .02, -.14, .08, .02), v("Yoga set", 1.1, -.1, .18, .18, -.08, .06, .2, -.22, .02), v("Swimsuit", .9, -.04, -.02, -.04, .1, .08, .02, .02, .12)],
  handbag: [v("Tote", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Shoulder bag", 1.05, -.04, .16, .04, -.14, .04, .14, -.12, .02), v("Clutch", .94, -.1, .2, .02, -.24, .04, .16, -.12, .02), v("Backpack", .96, .24, .06, .14, .16, -.12, -.18, .08, -.18), v("Weekender", 1.14, -.14, .02, .16, .02, .1, .16, -.2, .02)],
  cap: [v("Baseball cap", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Beanie", .94, .1, .12, .04, .02, -.02, -.04, .02, -.04), v("Bucket hat", 1, .14, .24, -.06, .04, -.1, -.04, -.02, -.1), v("Sun hat", 1.08, -.22, .02, -.02, .06, .16, .16, -.12, .24), v("Trucker cap", .92, .1, .06, -.08, .04, -.02, -.2, .16, -.12)],
  sunglasses: [v("Pilot style", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Square", 1.02, .06, .12, .06, -.02, -.04, .04, -.04, -.08), v("Round", 1, .16, .2, -.02, -.06, -.1, -.04, .02, -.12), v("Cat-eye", 1.06, -.08, .2, .04, -.12, .08, .16, -.14, .06), v("Sport", .96, .06, -.08, .14, .12, .02, -.06, .04, -.12)],
  sneakers: [v("Low canvas", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Running shoe", 1.1, -.04, -.04, .18, .04, .06, .08, -.1, .02), v("High-top", 1.04, .18, .16, -.06, .02, -.14, -.06, -.02, -.22), v("Chunky", 1.12, .12, .26, .02, -.06, -.12, .08, -.18, -.2), v("Slip-on", .9, .04, .02, -.02, .1, .08, -.12, .12, .14)],
  jacket: [v("Puffer", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Parka", 1.06, -.04, .02, .04, .08, .06, .02, -.06, .02), v("Wool coat", 1.14, -.22, .02, .16, -.16, .1, .24, -.22, .14), v("Fleece", .84, .12, .02, .02, .14, .02, -.18, .18, .04), v("Raincoat", .88, .06, .08, .04, .14, .02, -.14, .1, -.04)],
  earbuds: [v("Everyday", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Sport", 1.04, .06, .02, .18, .02, -.04, -.02, -.08, -.12), v("Wired earphones", .82, .1, -.1, -.16, .06, .08, -.22, .26, .14), v("Open-ear set", 1.12, -.12, .16, .18, .02, .04, .14, -.2, .02), v("Sleep buds", 1.08, -.14, -.04, .08, .16, .12, .12, -.16, .08)],
  headphones: [v("Over-ear", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("On-ear", .9, .12, .04, -.02, .04, .02, -.14, .14, .02), v("Gaming headset", 1.03, .28, .12, .02, .06, -.2, -.18, .04, -.28), v("Studio", 1.14, .06, .16, .12, -.18, .04, .2, -.22, -.06), v("Kids'", .82, -.24, -.24, -.2, .3, -.04, -.14, .12, -.02)],
  smartwatch: [v("Round watch", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Square watch", 1.02, .06, .12, .1, .02, -.06, -.02, -.04, -.08), v("Fitness band", .82, .18, 0, .06, .04, .02, -.2, .24, .04), v("Kids' watch", .86, -.24, -.24, -.18, .3, -.02, -.1, .12, .04), v("Outdoor watch", 1.14, -.06, .1, .12, -.06, .1, .16, -.22, -.04)],
  smartspeaker: [v("Tall", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Mini", .84, .16, .06, .04, .04, -.02, -.16, .18, .02), v("Screen speaker", 1.12, -.12, -.02, .08, .14, .08, .1, -.16, .14), v("Soundbar", 1.1, -.06, .06, .12, .04, .12, .16, -.16, -.02), v("Party speaker", 1.04, .26, .22, .02, -.04, -.14, -.12, .02, -.24)],
  gamepad: [v("Classic pad", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Pocket console", 1.14, .1, .14, .12, .12, -.08, .06, -.14, -.12), v("Arcade stick", 1.08, .06, .18, .06, -.14, .1, .08, -.14, 0), v("Racing wheel", 1.14, .02, .06, .14, .06, .06, .16, -.2, -.12), v("Retro pad", .84, -.04, .12, .08, -.04, .16, -.14, .16, .12)],
  tablet: [v("Slim", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Drawing tablet", 1.1, .16, .24, .08, -.12, -.1, .08, -.18, -.18), v("Kids' tablet", .86, -.24, -.24, -.16, .3, -.04, -.12, .14, .04), v("E-reader", .82, .02, -.08, .06, -.1, .16, -.04, .12, .24), v("Work tablet", 1.14, .12, .04, .24, -.12, .02, .16, -.2, -.12)],
  camera: [v("Mirrorless", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Instant camera", .82, .24, .22, -.04, .12, -.1, -.18, .16, -.12), v("Action camera", .92, .18, .16, .12, .06, -.1, -.06, .04, -.24), v("Retro compact", 1.06, -.04, .22, .08, -.14, .08, .16, -.16, .1), v("Video camera", 1.08, -.12, -.06, -.02, .18, .12, .04, -.1, .1)],
  smartphone: [v("Flagship", 1, 0, 0, 0, 0, 0, 0, 0, 0), v("Compact", .9, .12, .02, .04, .04, .04, -.12, .14, .02), v("Foldable", 1.14, -.06, .24, .16, -.14, -.04, .22, -.24, -.12), v("Rugged phone", .98, -.06, -.1, -.06, .12, .12, -.12, .1, .06), v("Easy phone", .82, -.24, -.24, -.18, -.04, .12, -.2, .18, .3)],
};
export const modelOf = (o: { cat: string; model?: number }): Model | undefined => MODELS[o.cat]?.[o.model ?? 0];
/** How size, look and specials change what each group thinks of it. */
export const shapeFit = (o: Shape) => { const parts = [FORMATS[o.format].fit, styleOf(o.style).fit, ...(o.model ? [modelOf(o)?.fit ?? []] : []), ...extrasOf(o.extras, cat(o.cat).industry).map((x) => x.fit)]; return SEGS.map((_, g) => parts.reduce((a, f) => a + (f[g] ?? 0), 0)); };
export const shapeCost = (o: Shape) => FORMATS[o.format].cost * styleOf(o.style).cost * (modelOf(o)?.cost ?? 1) * (1 + extrasOf(o.extras, cat(o.cat).industry).reduce((a, x) => a + x.cost, 0));
export const PLAIN = { format: 1, style: "clean", extras: [] as string[], effort: 1 };
export const tierOf = (id: string) => cat(id).tier ?? 1;
export const TIER = [{ name: "", k: 0 }, { name: "Simple", k: .7 }, { name: "Skilled", k: 1 }, { name: "Expert", k: 1.6 }];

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
/** A second color that goes with the first, for brands that have not chosen one. */
const PARTNER: Record<string, string> = { "#e2557b": "#f0c02e", "#e8912d": "#2f6fd0", "#f0c02e": "#2b3a4a", "#4f9d4a": "#f0c02e", "#1f8f86": "#e8912d", "#2f6fd0": "#f0c02e", "#7a57c2": "#e2557b", "#b8433a": "#ffffff", "#2b3a4a": "#e8912d", "#8c6239": "#f0c02e",
  // rivals
  "#5a3a6e": "#e8c9a0", "#4aa3c7": "#ffffff", "#6fa35a": "#8c6239", "#d9402f": "#ffd25a", "#2f8fbf": "#e2557b", "#e0a020": "#b8433a", "#5a9a3c": "#ffffff", "#c9523f": "#2f6fd0", "#1f4a3f": "#d9b45a" };
export const secondFor = (color: string) => PARTNER[color] ?? "#ffffff";
export const COLOR_NAMES: Record<string, string> = { "#ffffff": "White", "#e2557b": "Pink", "#e8912d": "Orange", "#f0c02e": "Yellow", "#4f9d4a": "Green", "#1f8f86": "Teal", "#2f6fd0": "Blue", "#7a57c2": "Purple", "#b8433a": "Red", "#2b3a4a": "Navy", "#8c6239": "Brown" };
export const SECOND_COLORS = ["#ffffff", "#e2557b", "#e8912d", "#f0c02e", "#4f9d4a", "#1f8f86", "#2f6fd0", "#7a57c2", "#b8433a", "#2b3a4a", "#8c6239"];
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
/** The workshop that comes along with a bought rival. It only works for that product. */
export const WORKS: Supplier = { id: "works", name: "The old workshop", line: "Came with the brand, works only for it", quality: 54, cost: 1.15, out: 10_000 };
export const supplierOf = (id: string) => (id === WORKS.id ? WORKS : SUPPLIERS.find((x) => x.id === id)!);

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
    { name: "Test bench", cost: 220_000, upkeep: 10_000, gives: "2 projects at a time" },
    { name: "Research lab", cost: 900_000, upkeep: 28_000, gives: "3 projects, 40% faster · 3 specials" },
    { name: "Innovation center", cost: 3_000_000, upkeep: 70_000, gives: "4 projects, 80% faster · 3 specials" }] },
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
export interface RivalSeed { id: string; name: string; industry: IndustryId; color: string; second?: string; position: string; quality: number; price: number; design: number[]; know: number }
export const RIVALS: RivalSeed[] = [
  { id: "lumiere", name: "Lumière", industry: "beauty", color: "#5a3a6e", position: "luxury", quality: 66, price: 1.5, design: [.35, .1, .5, .05], know: .7 },
  { id: "dermadaily", name: "Derma Daily", industry: "beauty", color: "#4aa3c7", position: "everyday", quality: 47, price: 1, design: [.4, .15, .1, .35], know: .72 },
  { id: "fern", name: "Fern & Co", industry: "beauty", color: "#6fa35a", position: "care", quality: 42, price: .92, design: [.15, .5, .1, .25], know: .45 },
  { id: "bigtop", name: "Big Top Toys", industry: "toys", color: "#d9402f", position: "everyday", quality: 46, price: 1, design: [.5, .15, .25, .1], know: .78 },
  { id: "brightmind", name: "Bright Minds", industry: "toys", color: "#2f8fbf", position: "premium", quality: 58, price: 1.3, design: [.15, .5, .25, .1], know: .5 },
  { id: "zapco", name: "Zapco", industry: "toys", color: "#7a57c2", second: "#4f9d4a", position: "young", quality: 36, price: .8, design: [.45, 0, .05, .5], know: .55 },
  { id: "crunchco", name: "Crunch Co", industry: "food", color: "#e0a020", position: "everyday", quality: 44, price: .98, design: [.5, .05, .2, .25], know: .85 },
  { id: "greenfield", name: "Greenfield", industry: "food", color: "#5a9a3c", position: "care", quality: 55, price: 1.28, design: [.25, .55, .1, .1], know: .5 },
  { id: "pennywise", name: "Penny's", industry: "food", color: "#c9523f", position: "value", quality: 30, price: .7, design: [.45, .05, .4, .1], know: .65 },
  { id: "maisonvert", name: "Maison Vert", industry: "fashion", color: "#1f4a3f", position: "luxury", quality: 68, price: 1.6, design: [.35, .05, .1, .5], know: .6 },
  { id: "loopwear", name: "Loop", industry: "fashion", color: "#e2557b", second: "#2b3a4a", position: "young", quality: 38, price: .75, design: [.6, .25, .05, .1], know: .75 },
  { id: "northtrail", name: "Northtrail", industry: "fashion", color: "#8c6239", second: "#4f9d4a", position: "everyday", quality: 52, price: 1.08, design: [.1, .4, .45, .05], know: .55 },
  { id: "orbit", name: "Orbit", industry: "tech", color: "#2b3a4a", second: "#4aa3c7", position: "premium", quality: 66, price: 1.42, design: [.3, .5, .1, .1], know: .8 },
  { id: "kanto", name: "Kanto", industry: "tech", color: "#2f6fd0", second: "#ffffff", position: "everyday", quality: 50, price: 1, design: [.35, .1, .2, .35], know: .72 },
  { id: "budgetron", name: "Budgetron", industry: "tech", color: "#e8912d", second: "#7a57c2", position: "value", quality: 32, price: .66, design: [.4, .05, .25, .3], know: .45 },
];
export const rivalSecond = (r: { id: string; color: string }) => RIVALS.find((x) => x.id === r.id)?.second ?? secondFor(r.color);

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
/** So that the picture fits the name. */
export const WOMEN = new Set(["Ada", "Carla", "Elena", "Greta", "Irene", "Kaya", "Marta", "Olga", "Quinn", "Rosa", "Tessa", "Uma", "Wanda", "Yara", "Bea", "Dana"]);
export const LAST = ["Alder", "Brandt", "Castro", "Duval", "Engel", "Ferrer", "Gallo", "Holm", "Ivers", "Jansen", "Keller", "Lindt", "Moreau", "Navas", "Okoro", "Petit", "Quist", "Rossi", "Sato", "Torres", "Ueda", "Varga", "Weiss", "Yilmaz", "Zapata", "Nair", "Mbeki", "Larsen"];
