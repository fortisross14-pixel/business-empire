import { useState } from "react";
import { howTo, install, useInstall } from "../../install";
import { Btn } from "./kit";
/** One button. Where the browser cannot ask, it says in a line what to tap. */
export function Install({ small, onStart }: { small?: boolean; onStart?: boolean }) {
  const st = useInstall(); const [help, setHelp] = useState(false); if (st === "app") return onStart ? null : <strong>Installed on this device</strong>; const how = howTo();
  if (st === "done") return <p className="note good" role="status">Installed. Open it from your apps, like any other.</p>;
  return <div className="stack" style={{ gap: 6 }}><Btn small={small} icon="down" onClick={() => { if (st === "ready") void install(); else setHelp(!help); }}>Install{onStart && <small>like an app, also without internet</small>}</Btn>
    {help && st === "manual" && <p className="note" role="status">{how.line}{how.own && <> The app keeps its own saves. To take a game along, use “Save to file” in the menu, then “Open a file” in the app.</>}</p>}</div>;
}
