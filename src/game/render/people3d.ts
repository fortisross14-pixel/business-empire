import * as THREE from "three";
import { Kit, rng, shade } from "./kit";
/** A cartoon bust for every director and chief, always the same for the same person. */
export function bust(look: number, role: string): THREE.Group {
  const r = rng(look + 7); const k = new Kit(); const P = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const skin = P(["#f3cda8", "#e8b78c", "#cf9465", "#a56b43", "#7d4d30", "#f6d8bd"]); const hair = P(["#2a2220", "#4a3024", "#7b4a25", "#b8803f", "#d9b56a", "#8b8f92", "#a03f24", "#e8e4dc"]);
  const wear = role === "factory" ? P(["#e8912d", "#2f6fd0", "#4a6a3a", "#c9523f"]) : P(["#27394a", "#3b3550", "#1f5a52", "#6b2f3d", "#5b6166"]); const fem = r() < .5;
  // shoulders, shirt, neck
  k.ball(.8, wear, 0, -.12, 0, .95, 4, { sx: 1.06, sz: .62, half: true }); k.box(.34, .3, .1, "#fbf8f1", 0, .3, .4); k.cyl(.17, .2, .36, shade(skin, -.12), 0, .52, .02, 14);
  if (role === "factory") { k.box(.2, .34, .06, "#f6e14a", -.36, -.05, .46); k.box(.2, .34, .06, "#f6e14a", .36, -.05, .46); } else if (!fem) k.box(.11, .3, .05, P(["#c9523f", "#e8b12d", "#2f8fa8"]), 0, .14, .47);
  const wide = .9 + r() * .2, long = 1.05 + r() * .18; const y = 1.2;
  k.ball(.44, skin, 0, y, 0, long, 3, { sx: wide * .95, sz: .95 }); k.ball(.3, skin, 0, y - .22, .08, .85, 2, { sx: wide });
  for (const s of [-1, 1]) { k.ball(.095, skin, s * .42 * wide, y - .02, 0, 1.25, 1, { sx: .6 }); k.ball(.068, "#ffffff", s * .155, y + .04, .375, 1.15, 2, { sz: .7 }); k.ball(.038, P(["#2c3a42", "#3f2c1f", "#2f5a44"]), s * .15, y + .04, .425, 1.1, 2, { sz: .7 }); k.at(s * .16, y + .17, .39, -s * .12, () => k.box(.15, .035, .04, shade(hair, -.15), 0, 0, 0)); }
  k.ball(.062 + r() * .025, shade(skin, -.06), 0, y - .08, .44, 1.1, 2); k.box(.17, .028, .03, fem ? "#b84a52" : shade(skin, -.4), 0, y - .235, .372);
  // hair
  const cut = Math.floor(r() * 4);
  if (role === "factory" && r() < .6) { k.ball(.5, "#f6c62f", 0, y + .16, -.02, .82, 3, { half: true }); k.cyl(.55, .57, .05, "#f6c62f", 0, y + .13, .06, 22); }
  else if (!fem && cut === 0) { k.ball(.2, hair, -.4, y + .02, -.12, 1.3, 1); k.ball(.2, hair, .4, y + .02, -.12, 1.3, 1); }
  else { k.ball(.485, hair, 0, y + .17, -.07, .84, 3, { sx: wide * .97, half: true }); k.ball(.47, hair, 0, y + .05, -.13, .95, 2, { sx: wide * .97, sz: .85 }); k.at(P([-.12, .1]), y + .42, .24, 0, () => k.ball(.22, shade(hair, .06), 0, 0, 0, .5, 2, { sx: 1.35 }));
    if (fem) { if (cut < 2) { for (const s of [-1, 1]) k.ball(.2, hair, s * .4, y - .24, -.08, 1.9, 2); k.ball(.4, hair, 0, y - .22, -.24, 1.15, 2); } else k.ball(.22, hair, 0, y + .55, -.18, 1, 2); } }
  if (!fem && r() < .4) { k.ball(.27, hair, 0, y - .32, .14, .62, 2, { sx: 1.2 }); k.box(.17, .026, .03, shade(skin, -.4), 0, y - .235, .4); k.box(.26, .05, .05, hair, 0, y - .17, .4); }
  if (r() < .38) for (const s of [-1, 1]) { const f = "#2b3338"; k.box(.21, .025, .03, f, s * .155, y + .12, .43); k.box(.21, .025, .03, f, s * .155, y - .06, .43); k.box(.025, .2, .03, f, s * .25, y - .055, .43); k.box(.025, .2, .03, f, s * .06, y - .055, .43); }
  return k.build();
}
