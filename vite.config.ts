import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
// The version number is the number of commits, so it goes up by itself with every publish.
let n = 0; try { n = Number(execSync("git rev-list --count HEAD").toString().trim()); } catch { /* not a git checkout */ }
const build = { n, date: new Date().toISOString().slice(0, 10) };
/** Writes the offline copy's file list: everything the game needs, without the Classic edition and its pictures. */
const offline: Plugin = {
  name: "offline-copy",
  writeBundle(o, bundle) {
    const classic = Object.values(bundle).filter((f) => f.type === "chunk" && f.facadeModuleId?.endsWith("/src/App.tsx")).map((f) => f.fileName);
    const files = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", ...Object.keys(bundle).filter((f) => f !== "index.html" && f !== "version.json" && !f.endsWith(".map") && !classic.includes(f)).sort()];
    const name = `offline-be-${String(n).padStart(6, "0")}-${createHash("sha1").update(files.join()).digest("hex").slice(0, 8)}`;
    writeFileSync(join(o.dir!, "sw.js"), readFileSync("scripts/sw.js", "utf8").replace("__NAME__", name).replace("__FILES__", JSON.stringify(files)));
  },
};
export default defineConfig({
  plugins: [react(), { name: "version-file", generateBundle() { this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify(build) }); } }, offline],
  base: "./", // works under any GitHub Pages repository name
  define: { __BUILD__: JSON.stringify(build) },
  build: { chunkSizeWarningLimit: 900 },
});
