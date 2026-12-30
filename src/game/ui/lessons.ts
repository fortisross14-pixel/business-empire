// The first two business cases teach the game. A lesson is a list of steps; each one points at
// something real on the screen and waits until the player has done it, or has read it.
import type { S } from "../sim/state";
import { totalSales } from "../sim/growth";
import { G } from "../store";

type Now = typeof G;
export interface Step {
  title: string; line: string | ((s: S) => string);
  /** what to point at */ at: string;
  /** a step to read: the text on its button */ ok?: string;
  /** a step to do: true once it is done */ done?: (s: S, g: Now) => boolean;
  /** where it happens: a department, "" for the map, or a window with the page inside it */
  sheet?: string; dialog?: "brand" | "product"; page?: number;
  /** time has to run for this one */ run?: boolean;
  /** happens on launch day */ launch?: boolean;
}
const NEXT = ".dialog footer .btn.main", FUNNEL = ".sheet .fun";
const field = (label: string) => `[data-t^="${label}"]`;
const read = (sheet: string, title: string, line: Step["line"], at: string, ok = "Next"): Step => ({ sheet, title, line, at, ok });
const design = (page: number, title: string, line: string, at: string, done?: Step["done"]): Step => ({ dialog: "product", page, title, line, at, ...(done ? { done } : { ok: "Next" }) });
const turn = (page: number, title: string, line: string): Step => design(page, title, line, NEXT, (_, g) => (g.draft?.at ?? 0) > page);

export const LESSONS: Record<string, Step[]> = {
  first: [
    read("", "This is your task", "Sell $25,000 worth of food. We do it together, step by step.", ".coach .aim", "Let’s go"),
    { sheet: "products", title: "First, a brand", line: "Everything you sell will carry its name.", at: ".sheet .empty .btn.main", done: (s, g) => s.brands.length > 0 || g.dialog?.kind === "brand" },
    { dialog: "brand", title: "What should it stand for?", line: "Every product inherits this promise. It wins some people and puts others off.", at: field("What it stands for"), ok: "Next" },
    { dialog: "brand", title: "Name, color, logo: your choice", line: "When you like it, create the brand.", at: NEXT, done: (s) => s.brands.length > 0 },
    { sheet: "products", title: "Now something to sell", line: "Open the product designer.", at: ".sheet .empty .btn.main", done: (s, g) => s.products.length > 0 || g.dialog?.kind === "product" },
    design(0, "Pick the cookies", "Cheap to make, and young families love them.", '[data-t="cookies"]', (_, g) => g.draft?.cat === "cookies"),
    turn(0, "Good choice", "Now give them a character."),
    design(1, "Nothing pleases everybody", "Every size, look and special wins some groups and loses others.", field("Look")),
    design(1, "Watch these bars", "Longer means that group wants it more. Try a look and see.", '[data-t="likes"]'),
    turn(1, "Happy with it?", "Then on to the customers."),
    design(2, "Choose Young families", "One clear group works better than everybody.", '[data-t="seg3"]', (_, g) => !!g.draft?.targets.length),
    design(2, "The recipe follows the group", "This is a good guess. You can change it.", field("What goes into it")),
    turn(2, "Ready for the kitchen", "Next: who makes it, and how carefully."),
    design(3, "How much care?", "More care gives more quality, but takes days. Days cost stars.", field("Development")),
    design(3, "Who bakes it?", "You have no factory yet, so a supplier does.", field("Made by")),
    turn(3, "The baker is chosen", "One page left: the price and the promise."),
    design(4, "The price in the shop", "Stores keep part of it, and the baker gets paid too.", field("Shop price")),
    design(4, "What the label says", "It starts with what your brand stands for. Poor work cannot be called Premium.", field("What does the label say?")),
    design(4, "Three things, one story", "Quality, price and label must fit together. Then people believe you.", ".trio"),
    { dialog: "product", page: 4, title: "Off to the bakery", line: "Start the development.", at: NEXT, done: (s) => s.products.length > 0 },
    { sheet: "stores", title: "It needs a shelf", line: "Tap Add under Bazaar.net. Bigger stores want a bigger company.", at: '[aria-label$="at Bazaar.net"]', done: (s) => s.listings.length + s.shops.length > 0 },
    { run: true, title: "The bakery is at work", line: (s) => (s.products[0]?.dev ? `Ready in ${s.products[0].dev} days. 3× is the fastest.` : "The first boxes are on their way."), at: ".time", done: (s) => !!s.opening || s.products.some((p) => p.launched !== null) },
    { launch: true, title: "Launch day", line: "Eight customers see it for the first time. Tap who will love it most.", at: ".crowd", done: (s, g) => !!s.products[0]?.verdict || (g.picked ?? null) !== null },
    { launch: true, title: "Open the doors", line: "Party or not, that is up to you. Then listen.", at: NEXT, done: (s) => !!s.products[0]?.verdict },
    { launch: true, title: "Everybody tells you why", line: "Remember it for your next product. Then carry on.", at: ".outcome", done: (s, g) => !!s.products[0]?.verdict && g.dialog?.kind !== "reveal" },
    read("products", "Four questions", "People buy only when all four go well. This table is the heart of the game.", FUNNEL),
    { sheet: "products", title: "Red shows the problem", line: "Nobody knows your cookies. This button leads to the cure.", at: '[data-t="fix"]', done: (s, g) => g.sheet === "marketing" || s.campaigns.length > 0 },
    read("marketing", "Tell the right people", "Your target group is already chosen. More groups cost more.", field("Who should hear it?")),
    read("marketing", "Where they look", "“Best fit” reaches your group for the least money.", field("Where?")),
    { sheet: "marketing", title: "What you get for it", line: "See how many people it wins, then start.", at: ".est", done: (s) => s.campaigns.length > 0 },
    { run: true, title: "Now watch it work", line: (s) => `Sold so far: $${Math.round(totalSales(s)).toLocaleString("en-US")}. We stop at $4,000.`, at: ".time", done: (s) => totalSales(s) >= 4_000 },
    read("products", "Better already", "Know it has grown. When sales stall, come here and fix the red one.", FUNNEL),
    read("products", "Cookies go off", "Too many in stock and you throw them away. Too few and shelves are empty. Pick what works well.", '[data-t="own"]'),
    read("finance", "Cash comes and goes", "You pay for goods and ads first. If it gets tight, the bank lends.", '[data-t="loan"]'),
    read("", "Now it is your turn", "This card tells you when something needs you. Good luck!", ".coach", "Finish the lesson"),
  ],
  unknown: [
    read("", "This is your task", "Sell $160,000 in one month. The serum is good, so why does nobody buy it?", ".coach .aim", "Let’s find out"),
    read("products", "Loved, but unknown", "Look at the targets: they want it, and hardly any of them know it.", FUNNEL),
    read("products", "One clear story", "Good quality, a proud price, a Premium label. When these three fit, people believe it.", ".trio"),
    read("products", "Hard to find, too", "One store chain sells it. We fix both.", '[data-t="where"]'),
    read("marketing", "Aim before you shoot", "The serum is made for these two groups. Leave the others out.", field("Who should hear it?")),
    read("marketing", "Say what they care about", "The small note tells you whether your message lands.", field("What do we say?")),
    read("marketing", "Keep this number low", "“Price for each” is what one new customer costs. Try another place and compare.", ".est .stats"),
    read("marketing", "Guess, or know?", "A study shows exactly what each group wants. You need it when nobody wants a product.", '[data-t="study"]'),
    { sheet: "marketing", title: "Start the campaign", line: "Put the budget where the price for each is lowest.", at: ".est .btn.main", done: (s) => s.campaigns.length > 0 },
    { sheet: "stores", title: "Now more shelves", line: "Add a second chain. Every chain has its own kind of customer.", at: '[data-t="chains"]', done: (s) => s.listings.length > 1 || s.shops.length > 0 },
    { run: true, title: "Give it a few weeks", line: (s) => `${Math.max(0, 25 - s.day)} days, then we look again.`, at: ".time", done: (s) => s.day >= 25 },
    read("products", "Look again", "More people know it and find it. The red one is always the next thing to fix.", FUNNEL),
    read("products", "Happy buyers come back", "Good skincare wins regulars. They leave when the price goes up or the shelf is empty.", '[data-t="own"]'),
    read("products", "The price is a lever", "The affluent hardly mind a high price. Bargain hunters do.", field("Shop price")),
    read("market", "You are not alone", "Rivals sell to the same people. Here you see how big each of them is.", ".sheet .in"),
    read("", "Now it is your turn", "Keep a campaign running, and look here when you are unsure.", ".coach", "Finish the lesson"),
  ],
};
/** The step the player is on, or null when no lesson is running. */
export const lessonStep = (s: S): Step | null => (s.lesson === undefined || s.lesson < 0 ? null : LESSONS[s.caseId]?.[s.lesson] ?? null);

export interface Point { at: string; title: string; line: string; ok?: string }
const RAIL: Record<string, string> = { products: "Products", stores: "Stores", marketing: "Marketing", finance: "Finance", market: "Market" };
/** Moves past everything already done, then says where to point. Going to the right place is part of the lesson, so a closed window or another page never leaves the player stuck. */
export function guide(s: S, g: Now): Point | null {
  const all = LESSONS[s.caseId]; let t = lessonStep(s); if (!all || !t) return null;
  for (;;) {
    const passed = t.dialog === "product" ? s.products.length > 0 || (g.dialog?.kind === "product" && (g.draft?.at ?? 0) > t.page!) : t.dialog === "brand" ? s.brands.length > 0 : false;
    if (!passed && !t.done?.(s, g)) break;
    s.lesson!++; t = lessonStep(s); if (!t) { s.lesson = -1; return null; }
  }
  const line = typeof t.line === "function" ? t.line(s) : t.line; const p: Point = { at: t.at, title: t.title, line, ok: t.ok };
  const day = !!s.opening || g.dialog?.kind === "reveal"; if (t.launch) return day ? p : null; if (day) return null;
  if (t.run) return g.dialog ? { ...p, at: ".dialog .x", line: "Close this window, so time can run." } : g.paused ? { ...p, line: "Press play. Time only runs when you want it to." } : p;
  if (t.dialog) {
    if (g.dialog?.kind !== t.dialog) return g.sheet === "products" ? { at: ".sheet .empty .btn.main", title: t.title, line: "Open this window again to go on." } : { at: '.rail [data-t="products"]', title: t.title, line: "Open Products." };
    return t.page !== undefined && (g.draft?.at ?? 0) < t.page ? { at: NEXT, title: t.title, line: "Go to the next page." } : p;
  }
  if (g.dialog) return { at: ".dialog .x", title: t.title, line: "Close this window first." };
  if (t.sheet && g.sheet !== t.sheet) return { at: `.rail [data-t="${t.sheet}"]`, title: t.title, line: `Open ${RAIL[t.sheet]}.` };
  if (t.sheet === "" && g.sheet) return { at: ".sheet > header .x", title: t.title, line: "Close this page to see the map." };
  return p;
}
