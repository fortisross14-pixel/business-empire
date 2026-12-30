// The offline copy. vite.config.ts fills in its name and the list of files on every build.
// The page itself always comes from the internet when there is one, so a new version shows up at the next start.
const NAME = "__NAME__", FILES = __FILES__, MINE = "offline-be-"; // never "business-empire-": the spare copy of the saves is called that
self.addEventListener("install", (e) => { e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, f === "./" ? { cache: "reload" } : {})))).then(() => self.skipWaiting())); });
// Keep the copy before this one as well: a page that is still open may need its pictures.
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith(MINE) && x !== NAME).sort().slice(0, -1).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
const stored = async (req) => { for (const k of (await caches.keys()).filter((x) => x.startsWith(MINE)).sort().reverse()) { const r = await (await caches.open(k)).match(req, { ignoreVary: true }); if (r) return r; } };
const page = async (req) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
  try { const r = await fetch(req.url, { cache: "no-cache", signal: c.signal }); if (r.ok) return r; return (await stored("./")) ?? r; } catch (e) { const r = await stored("./"); if (r) return r; throw e; } finally { clearTimeout(t); }
};
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("/version.json")) return;
  if (e.request.mode === "navigate") { e.respondWith(page(e.request)); return; }
  e.respondWith(stored(e.request).then((r) => r ?? fetch(e.request)));
});
