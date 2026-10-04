// Variant A — "Nested": clean clef stroke + two inner echo crescents (the logo's nesting inside the curl)
import { makeClef } from "./core.mjs";
const clef = makeClef({
  spine: [
    { role: "neck", a: 0, b: 1.15 },
    { role: "hood", a: 1.15, b: 2.9 },
    { role: "descent", a: 2.9, b: 4.6 },
    { role: "tail", a: 4.6, b: 7.35 },
  ],
  echoes: [
    { role: "echo1", a: 1.25, b: 4.5, w: 0.2, gap: 0.075 },
    { role: "echo2", a: 1.75, b: 3.95, w: 0.13, gap: 0.065, inside: "echo1" },
  ],
  order: ["hood", "descent", "echo1", "tail", "head", "echo2", "dotHi", "dotLo"],
});
export default { pieces: () => clef.build({}), poses: () => [
  { label: "rest", pieces: clef.build({}) },
  { label: "anticipate", pieces: clef.build({ open: -0.08, echoGap: -0.5, dots: -0.4, ball: 0.94, sy: 1.03 }) },
  { label: "kick", pieces: clef.build({ open: 0.14, swing: 4, weight: 0.12, echoLag: { echo1: 0.3, echo2: 0 }, dots: 1, dotStretch: 0.5, ball: 1.12, tail: 1, sy: 0.9 }) },
  { label: "rebound", pieces: clef.build({ open: -0.04, echoLag: { echo1: 1.6, echo2: 2.2 }, dots: -0.25, tail: -0.6 }) },
] };
