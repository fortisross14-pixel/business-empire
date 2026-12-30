// Installing the game like an app. Some browsers hand us an install question to ask at the right moment;
// the others can only be told where the player finds it.
import { useSyncExternalStore } from "react";

interface Ask extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let ask: Ask | null = null, done = false; const subs = new Set<() => void>(); const tell = () => subs.forEach((f) => f());
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e as Ask; tell(); });
addEventListener("appinstalled", () => { ask = null; done = true; void navigator.storage?.persist?.(); tell(); });
/** Are we running as an installed app already? */
const asApp = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
export type InstallState = "app" | "ready" | "done" | "manual";
const state = (): InstallState => (asApp() ? "app" : done ? "done" : ask ? "ready" : "manual");
export const useInstall = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, state);
export async function install(): Promise<boolean> { const a = ask; if (!a) return false; ask = null; await a.prompt(); const r = (await a.userChoice).outcome === "accepted"; if (r) done = true; tell(); return r; }
/** Where to find it by hand. own = the app keeps its own saves, apart from the browser. */
export function howTo(ua = navigator.userAgent, touch = navigator.maxTouchPoints): { line: string; own: boolean } {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1)) return { line: "Tap the Share button of your browser, then “Add to Home Screen”.", own: true };
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return { line: "In Safari’s menu at the top choose File, then “Add to Dock”.", own: true };
  if (/Firefox/.test(ua) && !/Android/.test(ua)) return { line: "Firefox cannot install games. Open this page in Chrome or Edge.", own: false };
  return { line: "Open your browser’s menu and choose “Install” or “Add to home screen”. If you have installed it before, open it from your apps.", own: false };
}

/** Keeps a copy of the game on the device, so it opens without internet. */
export function keepOffline() { if (import.meta.env.PROD && "serviceWorker" in navigator) addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").then((r) => r.update()).catch(() => { /* it still plays online */ }); }); }
