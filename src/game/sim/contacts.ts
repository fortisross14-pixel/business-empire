// The address book: people you keep from one company to the next. Stars buy them, two come along.
export interface Contact { id: string; name: string; job: string; gives: string; stars: number; look: string; /** gates in growth.ts that open at once */ opens?: string[] }
export const CONTACTS: Contact[] = [
  { id: "writer", name: "Nora Blum", job: "Magazine editor", gives: "Magazines and billboards from the first day", stars: 3, look: "person-customer-17", opens: ["media:press", "media:street"] },
  { id: "inventor", name: "Teo Marsh", job: "Inventor", gives: "25 know-how in your first industry, so more specials", stars: 3, look: "person-cto-10" },
  { id: "friend", name: "Mina Costa", job: "Knows everybody", gives: "Three wishes known before your first design", stars: 3, look: "person-customer-19" },
  { id: "landlady", name: "Greta Holt", job: "Landlady", gives: "Your first boutique: free fittings, no rent for a year", stars: 3, look: "person-customer-14" },
  { id: "spy", name: "Ivo Lang", job: "Left a rival", gives: "Teardown in your playbook from the start", stars: 3, look: "person-customer-20" },
  { id: "buyer", name: "Sam Okoro", job: "Store buyer", gives: "ValueMart and the specialist chains open at once", stars: 4, look: "person-customer-11", opens: ["chain:valuemart", "chain:glow", "chain:playworld", "chain:freshly", "chain:stylehouse", "chain:volt"] },
  { id: "craft", name: "Alma Reyes", job: "Head of Atelier Nine", gives: "Fine work by Atelier Nine, and skilled products", stars: 4, look: "person-cto-5", opens: ["supplier:atelier9", "tier:2"] },
  { id: "agent", name: "Dex Moreno", job: "Agent of the famous", gives: "Famous names in your playbook from the start", stars: 5, look: "person-customer-18" },
  { id: "captain", name: "Lene Aas", job: "Mayor of Norhaven", gives: "Start in Norhaven: bigger, richer, more expensive", stars: 5, look: "person-backer-8" },
];
export const contact = (id: string) => CONTACTS.find((c) => c.id === id);
export const TAKE = 2;
export interface Legacy { runs: Record<string, number>; owned: string[] }
export const noLegacy = (): Legacy => ({ runs: {}, owned: [] });
export const wonStars = (cases: Record<string, number>, l: Legacy) => Object.values(cases).reduce((a, x) => a + x, 0) + Object.values(l.runs).reduce((a, x) => a + x, 0);
export const freeStars = (cases: Record<string, number>, l: Legacy) => wonStars(cases, l) - l.owned.reduce((a, id) => a + (contact(id)?.stars ?? 0), 0);
/** Two copies of the same book: the best of both. */
export const joinLegacy = (...all: (Legacy | null | undefined)[]): Legacy => { const o = noLegacy(); for (const a of all) { for (const [k, v] of Object.entries(a?.runs ?? {})) if (typeof v === "number") o.runs[k] = Math.max(o.runs[k] ?? 0, Math.min(8, v)); for (const id of a?.owned ?? []) if (contact(id) && !o.owned.includes(id)) o.owned.push(id); } return o; };
