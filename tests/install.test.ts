import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
let howTo: typeof import("../src/install").howTo;
beforeAll(async () => { vi.stubGlobal("addEventListener", () => {}); howTo = (await import("../src/install")).howTo; });
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1", MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";
describe("installing the game", () => {
  it("tells people where to find it when the browser cannot ask", () => {
    expect(howTo(IPHONE, 5)).toMatchObject({ own: true }); expect(howTo(IPHONE, 5).line).toContain("Add to Home Screen");
    expect(howTo(MAC, 5).line).toContain("Add to Home Screen"); // an iPad says it is a Mac
    expect(howTo(MAC, 0).line).toContain("Add to Dock");
    expect(howTo("Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0", 0).line).toContain("Chrome or Edge");
    expect(howTo("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/140.0 Safari/537.36", 0).line).toContain("Install");
  });
  it("never throws away the spare copy of the saves when it clears old offline copies", () => {
    const sw = readFileSync("scripts/sw.js", "utf8"), save = readFileSync("src/game/save.ts", "utf8"), vite = readFileSync("vite.config.ts", "utf8");
    const mine = sw.match(/MINE = "([^"]+)"/)![1], spare = save.match(/CACHE = "([^"]+)"/)![1];
    expect(spare.startsWith(mine)).toBe(false); expect(vite).toContain("`" + mine);
  });
  it("has one place for the name and one for the files, and never keeps the version file", () => {
    const sw = readFileSync("scripts/sw.js", "utf8"); expect(sw.split("__NAME__").length).toBe(2); expect(sw.split("__FILES__").length).toBe(2); expect(sw).toContain('endsWith("/version.json")');
  });
});
