// The two ways to start a company, and the talents and backers that go with them.
export interface Talent { id: string; name: string; line: string; gives: string; look: number }
export const TALENTS: Talent[] = [
  { id: "maker", name: "The maker", line: "You know how it is made", gives: "20 know-how from day one", look: 41 },
  { id: "seller", name: "The seller", line: "You could sell anything", gives: "Campaigns reach 30% more people", look: 77 },
  { id: "saver", name: "The saver", line: "The bank trusts you", gives: "Bigger loans, lower interest", look: 118 },
];
export interface AngelSeed { id: string; name: string; line: string; gives: string; cash: number; share: number; look: number }
export const ANGELS: AngelSeed[] = [
  { id: "banker", name: "Vera Lindt", line: "Made a fortune in banking", gives: "The most money", cash: 1_700_000, share: .35, look: 204 },
  { id: "merchant", name: "Omar Castro", line: "Ran stores for thirty years", gives: "No listing fees at any chain", cash: 1_250_000, share: .28, look: 311 },
  { id: "engineer", name: "Ingrid Holm", line: "Built factories all her life", gives: "A working factory with a director", cash: 950_000, share: .3, look: 522 },
];
/** What an angel expects, one promise after the other. */
export const PROMISES = [
  { text: "Sell $150,000 in one month", months: 12, goal: 150_000, cheque: 500_000 },
  { text: "Sell $600,000 in one month", months: 30, goal: 600_000, cheque: 1_000_000 },
];
