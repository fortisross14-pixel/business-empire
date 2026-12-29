import "./style.css";
import { useEffect } from "react";
import { G, set, useG } from "../store";
import { Home } from "./home";
import { Game } from "./shell";
import { sfx } from "../sfx";
import { Guard } from "./Guard";
export default function App() { return <Guard><Screens /></Guard>; }
function Screens() {
  const g = useG();
  useEffect(() => { const k = (e: KeyboardEvent) => { if (G.screen !== "game" || G.dialog || (e.target as HTMLElement).closest?.("input,select,[role=dialog]")) return; if (e.key === " ") { e.preventDefault(); sfx("click"); set({ paused: !G.paused }); } else if ("123".includes(e.key)) set({ paused: false, speed: +e.key }); else if (e.key === "Escape" && G.select) set({ select: null }); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  return <div className={`be3 ${g.settings.big ? "big" : ""} ${g.settings.calm ? "calm" : ""}`}>{g.screen === "home" ? <Home /> : <Game />}<div className="rotate"><h2>Turn your tablet sideways</h2><p>This game needs a wide screen, a tablet or a laptop.</p></div></div>;
}
