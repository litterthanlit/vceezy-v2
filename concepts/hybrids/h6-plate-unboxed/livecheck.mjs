// Compare runtime live() poses (from rest samples) with rebuilt poses.
import { engine } from "./lib.mjs";
import * as M from "./concept-g.mjs";
const spec = M.default;
const o = spec.opts;
const rest = engine(spec.pieces());
const items = [];
for (const [label, k] of M.POSES) {
  const lv = M.live(o, rest, k);
  items.push({ label: label + " · live()", raw: true, pieces: () => lv.map((outline) => ({ outline })) });
  items.push({ label: label + " · rebuilt", pieces: () => M.build(o, k) });
}
export default items;
