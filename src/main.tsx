import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { keepOffline } from "./install";
keepOffline();

// The 2.3 game stays available as the Classic edition; its code only loads when somebody opens it.
const Classic = lazy(() => import("./App"));
const Game = lazy(async () => { const m = await import("./game/ui/App"); try { await Promise.all([document.fonts.load("800 40px 'Archivo Variable'"), document.fonts.load("500 15px 'Archivo Variable'")]); } catch { /* the system font will do */ } return m; });
const classic = location.hash === "#classic";
const Back = () => <button onClick={() => { location.hash = ""; location.reload(); }} style={{ position: "fixed", left: 10, bottom: 10, zIndex: 9999, minHeight: 44, padding: "0 14px", borderRadius: 9, border: 0, background: "#ffc22e", color: "#14262e", fontWeight: 700, cursor: "pointer" }}>Back to the new game</button>;
createRoot(document.getElementById("root")!).render(<Suspense fallback={<div style={{ display: "grid", placeItems: "center", height: "100vh", font: "600 18px system-ui", color: "#14262e", background: "#c4e4ec" }}>Opening the office…</div>}>{classic ? <><Classic /><Back /></> : <Game />}</Suspense>);
