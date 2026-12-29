import { test } from "vitest";
import { run } from "./bot";
import { marketSize } from "../src/game/sim/market";
import { newGame } from "../src/game/sim/state";
import { CATEGORIES } from "../src/game/sim/data";
test("report", () => {
  const s = newGame("x", "#000", "beauty", "normal", 1);
  console.log(CATEGORIES.map((c) => `${c.id} ${(marketSize(s, c.id, "aurelia") / 1e3) | 0}k`).join(" · "));
  console.log("beauty, pros+trend, premium, grow"); run({ industry: "beauty", cats: ["serum", "moisturizer", "cleanser", "sunscreen"], targets: [1, 2], position: "premium", material: 2, ratio: 1.15, grow: true }, 1440, true);
  console.log("food, families, value, no growth"); run({ industry: "food", cats: ["cereal"], targets: [3, 6], position: "value", material: 1, ratio: .9 }, 720, true);
  console.log("tech bad fit"); run({ industry: "tech", cats: ["earbuds"], targets: [7], position: "young", material: 0, ratio: 1.4 }, 720, true);
}, 60000);
