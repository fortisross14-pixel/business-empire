import { execSync } from "node:child_process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// The version number is the number of commits, so it goes up by itself with every publish.
let n = 0; try { n = Number(execSync("git rev-list --count HEAD").toString().trim()); } catch { /* not a git checkout */ }
const build = { n, date: new Date().toISOString().slice(0, 10) };
export default defineConfig({
  plugins: [react(), { name: "version-file", generateBundle() { this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify(build) }); } }],
  base: "./", // works under any GitHub Pages repository name
  define: { __BUILD__: JSON.stringify(build) },
  build: { chunkSizeWarningLimit: 900 },
});
