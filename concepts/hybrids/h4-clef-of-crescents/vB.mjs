// Variant B — "Spliced": the curl is built from logo crescents spliced tip-to-tip with hairline seams
import { makeClef } from "./core.mjs";
const clef = makeClef({
  split: true, seam: 0.55, splitGap: 0.05,
  spine: [
    { role: "neck", a: 0, b: 1.35 },
    { role: "hood", a: 1.35, b: 3.0 },
    { role: "descent", a: 3.0, b: 4.75 },
    { role: "tail", a: 4.75, b: 7.35 },
  ],
  echoes: [
    { role: "echo1", a: 1.5, b: 4.3, w: 0.16, gap: 0.075 },
  ],
  extra: () => ({}),
  order: ["hood", "descent", "echo1", "tail", "head", "dotHi", "dotLo", "head"],
});
export default { pieces: () => clef.build({}) };
