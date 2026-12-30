# Business Empire: the game loops

Written before the code of version 12. The first part is the design, the second part says how it is built.

## What was wrong (version 11)

| Finding | Why it matters |
|---|---|
| Launching a product was a line of text 35 days after a button | The central action had no moment, no reveal and no result to learn from |
| No natural start or end of a session | Time just ran; the only goals were a long list and one distant sales figure |
| Nothing opened after the last stage | Late money had nothing to buy but more of the same |
| Stars did nothing after four solved cases | **Dead resource** |
| Know-how only rose; reputation only opened doors | Weak sinks |
| "New version" reset an ageing meter for a fixed price | **Treadmill**: pay to stand still, no decision |
| Rivals got slightly better every month, whatever you did | **Treadmill**: pure number inflation |
| 18 one-off goals paid cash | A third goal system beside stages and promises, none of them a choice |

## 1. Core loop

**Launch a product → see who loves it and what they still wish for → spend the money and ideas on a new way to launch → rivals answer what you did, so the next launch is a different problem.**

- **Primary verb: launch.** Shape it, choose how to open, guess who will love it most, and watch eight customers react one after the other.
- **Why it feels good alone:** it is a guess with a quick, honest answer. Every group has one hidden wish, so even a well-planned product can surprise you, and every reaction names its reason.
- **Tested alone:** the *Launch room* in the main menu is only this verb: five launches, no money, no company, no reward but the score. If that is dull, the game is.

## 2. Session loop

| Length | Unit | Start | Goal | End |
|---|---|---|---|---|
| 1–2 min | Launch | An idea or a wish you heard | Win the groups you aimed at | Reactions, a new wish, first orders |
| 5–8 min | **Season** (90 days) | Board meeting: choose 1 of 3 plans, hear what rivals are preparing | The plan | Report: plan kept or missed, choose 1 of 3 rewards, "Save and stop here" |
| 20–30 min | **Year** (4 seasons) | A new year | Keep as many plans as you can | Up to 3 stars |

A business case is its own short session with its own task, so cases have no board meetings.

## 3. Meta loop

- **Stays when a company ends:** stars, and the **address book**.
- **Stars come from** business cases, good years, and handing over a grown company.
- **Stars buy contacts.** You take up to two into each new company. A contact opens something you otherwise could not do at that point (magazines from day one, a famous-names agent, another home city), never "+10%".
- **Each company is new:** the hidden wishes are dealt again.

## 4. Economy

| Resource | Kind | Comes from | Goes to |
|---|---|---|---|
| **Cash** | soft | sales, contracts, name lending, loans, backers | goods, development, openings, ads, shops, factories, people, famous names, shelf deals, buying rivals |
| **Ideas** | scarce | a right guess, a launch many groups love, a kept plan, the first rival you stop each season | plays (once each); openings of new versions, test groups and rival teardowns (again and again) |
| **Known wishes** | scarce, goes stale | launches, customer studies, test groups | used up by designing for them; groups move on to something new |
| **Reputation** | slow | quality that customers experience, flagships | lending your name, sales, failed pre-orders; opens stores and talent |
| **Know-how** | slow | making things, research, teardowns | opens specials; costs cash and lab time |
| **Stars** | across companies | cases, years, handing over | contacts |

Reinvesting always asks the same question: **more of what works (cash), or a new way to work (ideas)?**

## 5. Progression

- **Vertical:** five company stages (the fifth, "Group", at $1.2M of sales in one month); factories, people and offices as before.
- **Horizontal: the playbook.** Nine plays in three rows. Each adds a new decision, none is a percentage.

| Launching | Fame | Rivals |
|---|---|---|
| Free samples: open to everybody, paid in goods | Flash sale: empty the shelves, at a price in reputation | Teardown: open a rival's product and learn from it |
| Pre-orders: cash today, trouble if it disappoints | Club: one group never gets tired of the brand | Shelf deal: nobody can push you out of a store |
| Exclusive: one chain pays and pushes, the others wait | Famous names: put a known character on a product | Takeover: buy a rival, its brand and its shops |

- **Early** (kitchen table, start-up): one bet at a time. Which product, for whom?
- **Middle** (small company, company): several products, your own factory, rivals with plans. What do I defend, what do I start?
- **Late** (group): buying rivals, a family of brands. Which brand gets which customers, and when do I hand over?

## 6. Escalation

Rivals no longer improve by themselves. Each season they **announce moves aimed at what you did**, with a date, and each can be answered with something you already know how to do:

| Move | Aimed at | Answer before the date |
|---|---|---|
| Copy | your best product | bring out a new version |
| Shelf war | your best store chain | a shelf deal, or pay the chain to stay |
| Ad attack | the group that buys most from you | start a new campaign for that group alone, still running that day |
| Price war | your main category | take part with a lower price, or sit it out |

One move in a start-up's season, up to three for a group. Bought rivals are replaced by a newcomer who aims at the customers you serve worst.

## 7. Choices that change the next cycle

1. **Which plan?** It decides what counts this season and what you prepare.
2. **How to open?** Pre-orders give cash now and risk reputation. An exclusive pays, but closes other stores for 90 days.
3. **Which wish to answer?** Designing for one group usually puts another off.
4. **Which reward?** One of three; the other two are gone.
5. **Which play?** Ideas for one play are ideas not spent on test groups.

## 8. Feedback for the launch

- The designer's bars move with every tap, and the product picture changes at once.
- The guess comes **before** the reveal.
- Customers react one by one, about a third of a second apart, with a rising tone. The best one comes last, larger.
- Every face says why in a few words.
- Then a stamp with the verdict, cash from pre-orders or an exclusive, and the wish somebody mentioned.
- One tap skips to the end. "Movement: still" shows everything at once. Nothing is told by color or sound alone.

## 9. Return hooks

Reasons to come back that are part of the game, with no daily gifts and nothing lost by staying away:

- The board meeting ends with what comes next: rivals' dates and the new plan.
- The main menu shows the nearest one under "Continue": a rival's date, a product nearly ready, how far the next stage is.
- A wish you know and have not answered yet.
- A contact that is one or two stars away.

## Treadmills and dead resources, and what happens to them

| Risk | Answer |
|---|---|
| New versions as upkeep | A new version now answers a wish or beats a copy, and has four ways to open. Ageing stays, but slower, and a club stops it for one group |
| Rivals' quality creeping up | Removed from long games |
| Goals paying cash | Removed from long games; plans replace them |
| Wishes that change for ever | Only one group a season moves on, and it is announced. *Watch this one* |
| Ideas once the playbook is full | Every new version can use one or two on launch day; test groups and teardowns too. Measured after version 16: 3 left over after five years |
| **Stars once every contact is bought** | **Accepted.** They become a record. Adding things to buy only to use up stars would be a treadmill |
| **Cash very late** | Takeovers absorb it, but a company that has bought most rivals has little left to buy. That is the moment to hand it over |

---

# How it is built

## Data

```ts
// in the saved company (S); all optional, so older saves keep loading
ideas: number;
book: PlayId[];                                   // plays learned
wishes: Record<IndustryId, { k: string; known: boolean }[]>; // one per group; k = "style:playful" | "extra:refill" | "format:2"
opening: string | null;                           // product waiting for its launch day; stops the clock
season: { n: number; start: number; plan: Plan | null; kept: boolean[]; base: Figures };
board: "report" | "plan" | null;                  // meeting in progress; stops the clock
moves: { id; rival; kind: "copy" | "shelf" | "ads" | "price"; day: number; target: string; state: "coming" | "done" | "stopped" }[];
contacts: string[];                               // taken into this company
run: string;                                      // key for its stars

// on things that exist already
Product.face?  Product.sale?  Product.only?  Product.verdict?   Brand.club?   Listing.safe?

// across companies, saved beside the case stars
legacy: { runs: Record<string, number>; owned: string[] }
// stars to spend = case stars + runs − price of owned contacts.
// Copies are merged by "highest" and "union", so nothing can be lost or counted twice.
```

## Session flow

```
new company → first season with a fixed plan (sell something) → clock runs
  product ready → LAUNCH DAY (clock stops) → open, guess, reactions → clock runs
  day 90, 180 … → REPORT → choose a reward → (every 4th: year, stars) → BOARD → choose a plan → clock runs
  at any meeting: save and stop · from "small company" on: hand over → stars → address book → new company
```

## Steps, in this order

1. Reactions and wishes; launch day; launch room. *The verb first, tested alone.*
2. Ideas and the playbook.
3. Seasons, plans, rewards, years.
4. Rivals' moves, takeovers, newcomers, the fifth stage.
5. Stars, address book, handing over; saving them.
6. Tests: every resource has a source and a sink, every move can be answered, old saves load, simulated players finish seasons.
7. Only then the picture sheets.

All seven are in the game since version 12. The rules are tested in `tests/loops.test.ts`: every play costs ideas and works, every rival move can be stopped, launches and address books survive saving, and a simulated player who listens to customers and rivals sells at least 30% more than one who only repeats what worked.

---

# Check after building (version 14)

The first part of this file is a design. This is the check that the built game does what it says: 40 to 50 simulated companies per kind of player, all five industries, three to five years, and replays of the same launch or season reward with each possible choice. The players are plain, not clever, and they cannot tell whether it is *fun*.

## What works

| Question | Measured |
|---|---|
| Does listening to customers and rivals pay? | 19 of 40 reach the last stage in five years. Of those who only repeat what worked: 0 of 40 |
| Is the opening a real choice for a new product? | Yes. A party or free samples: 50 to 80% more sales of it in 90 days, paid with cash. Pre-orders and an exclusive: cash now, fewer sales |
| Is there one best season reward? | No. Each of the seven was the best one in 13 to 29% of the cases where it was offered |
| Can the plans be kept? | Sales, places, groups, profit: about half the time by a player who works on them. Market share: a third |

## What did not work (repaired in version 16, see below)

| Finding | Measured | Suggested repair |
|---|---|---|
| **1. Ideas pile up from the third year** | About 47 earned in five years, about 20 spent, 26 left over (median). Nearly half come from answering rivals | Fewer free ideas, and something that is worth an idea again and again |
| **2. The ad attack answers itself** | Stopped 88% of the time by a player who ignores rivals, because any running campaign for that group counts | It takes a campaign started after the announcement |
| **3. On a new version the opening hardly matters** | Party or samples: 3 to 5% more sales. From the second year most launches are new versions | Openings of their own for a new version |
| **4. Buying a rival almost never happens** | 2 purchases in 40 companies in five years. They have about $640k in cash then; the cheapest rivals cost about $2M | Small rivals for sale earlier, or paying in parts |
| **5. Two plans are too hard** | "Launch something many groups like" 21%, "lift the reputation" 14% | Lower goals |

# The five repairs (version 16)

| Repair | Rule now |
|---|---|
| **Ideas** | Only the first rival stopped in a season brings one. A missed plan only does so when it was at least two thirds done. New versions spend them |
| **Ad attack** | Only a campaign counts that was started after the warning, for that group alone |
| **New versions** | Four openings: *just swap it* (free), *old for new* (cash; target groups buy more for 60 days), *bet on one group* (1 idea; that group for a year, lost if it does not like it), *limited edition* (2 ideas; 25% more expensive for 60 days, a weak launch costs reputation) |
| **Buying a rival** | Costs about half as much, can be paid in parts (40% now, the rest over three years at 7%, one at a time). Its best seller, its shelves and its workshop come along |
| **Plans** | "Launch something N groups like" starts from the company's own last launches (3 to 6). "Reputation" asks for most of what the brand is heading for, and is only offered when it is rising |

## Measured again

Same kinds of simulated players and seeds, 40 companies over five years unless noted.

| Question | Before | After |
|---|---|---|
| Ideas left after five years (median) | 26 | 3 |
| Ideas earned in five years | about 47 | about 36 |
| Ad attacks stopped by a player who ignores rivals | 88% | 0% |
| Ad attacks stopped by a player who watches them | 96% | 88% |
| New version, best opening against just swapping it (sales in 90 days) | +3 to 5% | +15 to 17% |
| Companies that buy a rival | 2 purchases | 31 purchases in 23 companies, first one around day 1290 |
| "Launch something N groups like" kept (steady, three years, 50 companies) | 21% | 59% |
| "Reputation" kept (same) | 14% | 36% |
| Last stage reached, listening player | 19 of 40 | 22 of 40 |
| Last stage reached, player who repeats | 0 of 40 | 0 of 40 |
| Companies that go broke, listening player | 1 to 3 of 40 | 4 of 40 |

- **New versions:** a limited edition is best when people already like the product (+17%), old for new when they do not (+15%). There a limited edition brings nothing and costs reputation.
- **Buying a rival:** compared with the same company not buying (16 cases), it earned about $40,000 to $90,000 more a month a year later, for a price of about $1M. None went broke through it.
- The player used for the "after" numbers also works on the "groups like" plan, so part of that gain comes from better play.

# Seeing the money (version 19)

- **Products are grouped by brand.** A brand's name opens all its products together: its own chart, and which product brings the money.
- **Revenue and margin over time**, by day (30), week (26) or month (24), for a product, a brand and, under Finance, the whole company. Margin is what is left after the goods, the stores' share and freight. Only finished weeks and months are drawn, because a running one always looks like a fall.
- **The day book** (`daily` in the save, `src/game/sim/timeline.ts`) keeps 27 weeks. A test checks it against the accounts in every business case. Older saves show their months at once and collect days from now on.
- Pre-orders, paid shelves and exclusive deals now count in a product's margin. Before, they only reached the company's accounts.

# Fair plans, and no more trap at zero (version 17)

**What was wrong**

- **Reputation:** nothing the player did moved it directly. The plan only measured where the brand was drifting, so doing nothing was the best way to keep it.
- **Profit and share:** goals were set from the best month and asked for 4 to 5 points of market share, when 1 to 2 are realistic.
- **Going broke:** a surprise of $25,000 emptied a small account. Then the maker, who sent a full day's goods or nothing, stopped, sales stopped, and there was no way back. An empty account even refused the free opening on launch day, which stops the clock.

| Rule now | |
|---|---|
| **Reputation** | A launch people love lifts it at once (more for an unknown brand), a flop costs 1.5. Only in the long games |
| **Reputation plan** | Asks for more than the brand would reach by itself, and says what holds it back: quality, empty shelves or a lent name |
| **Profit** | Measured from between the usual and the best month |
| **Market share** | One to two points instead of up to five |
| **Aim higher** | Its distance to the steady goal follows each kind of plan |
| **Little cash** | Makers send what can be paid. In long games they then only refill for ten days, a little of it on credit |
| **Surprises** | Cost a company that has shrunk less |
| **Launch day** | A free opening always works |

## Measured

80 companies over five years, played by somebody who works on each plan, is offered plans by chance, and aims higher half the time.

| Plan kept | Steady | Aim higher | Steady, player who does nothing about it |
|---|---|---|---|
| Reputation | 51% (was 37%) | 26% | 18% (was 60%) |
| Profit | 69% (was 50%) | 43% (was 15%) | 42% |
| Market share | 57% (was 27%) | 32% (was 12%) | 33% |
| Sales | 58% | 42% (was 21%) | 36% |
| Known by a group | 55% | 48% | 6% |
| Launch groups like | 74% | 57% | 0% |
| Places | 66% | 56% | 16% |

- **Going broke:** 7 of 80 in version 16, nearly all in tech. Now 1 of 40 without any new loan, and 0 of 80 when the player borrows when short, as the game suggests.
- **Growth:** 54 of 80 reach the last stage (44 of 80 before), 0 of 40 of those who only repeat themselves.
- The player of the "now" numbers also works on profit, places and reputation, which the earlier one did not. Part of the gain is better play.

## Still to watch

- Long games have become somewhat easier for a player who pays attention.
- Whether it is fun: simulated players cannot say.

## Quality, price and label (version 20)

Every product tells one story in three parts, and the parts have to fit together. The rules live in `src/game/sim/labels.ts`, the three boxes in `src/game/ui/label.tsx`.

| Part | Rule |
|---|---|
| **Quality** | Poor work cannot carry a big word: Everyday and Young from 25, Caring from 35, Premium from 50, Luxury from 68. The label is refused, not only punished |
| **Price** | Premium and Luxury are not believed when cheap, Honest value and Everyday not when expensive |
| **Label** | Caring & natural and Young & bold must be visible in the recipe, the look or the specials |

- **The brand decides most of it.** 60% of what a label does comes from what the whole brand stands for, 40% from the product's own label. A product without a choice takes the brand's label, or the nearest one its quality allows.
- **Clash.** A label far from the brand's image sells worse from day one. The distance sets how long people need: three natural products and then "Honest value" takes about 130 days. A campaign for that product halves the wait. Near labels (natural and everyday, natural and premium) do not clash.
- **The image moves.** Each product on sale has one voice, what the brand was has one, and the image moves 1% of the way every day. When another label holds more than half, the brand stands for that from then on.
- **The lasting price** of mixing: a brand that promises many things loses reputation. A second brand ($60k, unknown at first) is the other way out, so every clash is a choice: wait, advertise, change the label, or start a brand.
- **Balance** (80 simulated companies, 5 years): none bankrupt, 52 reach the last stage (54 before). All six missions stay solvable.

## Finding products (version 20)

Products can be listed **by brand** (inside a brand by type of goods) or **by type** (food, fashion, toys, beauty, electronics). Tapping a brand or a type opens its own page. The store table and the marketing menu use the same order, and the store table can show one type only.

## Installing and phones (version 21)
- **Laptop first.** `style.css` is the laptop and tablet layout. `phone.css` only rearranges it for upright screens (bars on top and at the bottom, one column, windows from below) and for phones on their side.
- **Install button** (main menu, menu): `src/install.ts` keeps the browser's install question until the player taps the button; where there is none it says in one line what to tap.
- **Offline copy:** `scripts/sw.js`, filled in by `vite.config.ts` on every build. It holds the game (about 7 MB) without the Classic edition, and never `version.json`. The page itself always comes from the internet first, so a new version shows at the next start. Its cache is called `offline-be-…`; `business-empire-3-copy` is the spare copy of the saves and must never be cleared by it.

## Every type of goods plays differently (version 22)

The rules live in `src/game/sim/goods.ts`, the card on the product page and the two windows in `src/game/ui/own.tsx`. Each type adds one rule and one decision.

| Type | Rule | Decision |
|---|---|---|
| **Food** | Goes off: 9 days (ready meals) to 36 (coffee). Suppliers deliver every 7 days, an own factory every 3. Demand swings from week to week | How many days to keep. The game forecasts waste and empty shelves for each choice |
| **Toys** | December demand is about three times higher and stores take nothing new from 1 December. Leftovers go to an outlet on the 26th | From 15 August: a careful, normal or big Christmas stock |
| **Fashion** | Every 90 days the clothes get old, and another look is in fashion | Leave it, fresh basics (cheap, age slowly) or the look of the season (dearer, sells best, ages fast) |
| **Beauty** | Good quality wins regulars, who buy whatever rivals do. Quality below 39 drives people away from the whole brand | Keep price, recipe and stock steady, or lose regulars |
| **Electronics** | Faults come back as repairs, spread over months | Quality, and a warranty of 6 months, 1 year or 3 years |

- **Stock table** (Factories): every product, how long it lasts, days to keep, and what is wrong. The game now also says why a delivery was too small: storage, cash or maker.
- **Storage is shared fairly.** The first product in the list used to take all the room, and goods the maker could not send kept room empty.
- **Collections cost** a share of what the product sold (3.5% or 6% of three months), up to a limit. With a fixed price small labels never got out of old clothes.
- **Food costs 14% more to make,** because it needs only a third of the stock. Without this, careless food companies always got rich.
- **New case, Sold out by Christmas:** starts on 1 September. Doing nothing, no ads or a careful stock all miss it.
- **Balance** (5 years): 60 careful companies, none bankrupt, 52 reach the last stage (food, beauty, toys and fashion 12 of 12, electronics 4 of 12). 40 careless ones: 2 bankrupt, 14 reach it.
