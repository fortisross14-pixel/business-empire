import { Component, type ReactNode } from "react";
import { G, saveNow } from "../store";
import { toFile } from "../save";
/** If a screen breaks, the company is still in memory: offer to save it and carry on. */
export class Guard extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return <div className="be3" style={{ display: "grid", placeContent: "center", justifyItems: "center", gap: 14, padding: 30, textAlign: "center", userSelect: "text" }}><h2>Something went wrong on this screen</h2><p>Your company is still here. Save it, then reload.</p>
      <div className="row"><button type="button" className="btn main" onClick={async () => { if (G.s) await saveNow(true); location.reload(); }}>Save and reload</button>{G.s && <button type="button" className="btn" onClick={() => toFile(G.s!, G.cases)}>Save to file</button>}</div><small>{String(this.state.err.message)}</small></div>;
  }
}
