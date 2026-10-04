// Variant C — "Pinched": head teardrop + ONE big logo crescent for the curl, tips meeting at the top;
// two crescents hidden inside the curl are revealed on the kick (the logo's nest), dots fire out.
import { makeClef } from "./core.mjs";
export const clef = makeClef({
  pinch: { s: 1.62, gap: 0.07, out: 0.75, in: 0.85, pow: 0.62 },
  spine: [
    { role: "neck", a: 0, b: 1.62 },
    { role: "top", a: 1.62, b: 3.0 },
    { role: "descent", a: 3.0, b: 4.8 },
    { role: "tail", a: 4.8, b: 7.35 },
  ],
  echoes: [
    { role: "echo1", a: 2.25, b: 5.2, w: 0.34, hidden: true },
    { role: "echo2", a: 2.5, b: 4.9, w: 0.26, hidden: true },
  ],
  order: ["head", "tail", "top", "descent", "echo1", "echo2", "dotHi", "dotLo"],
});
export const POSES = {
  rest: {},
  anticipate: { open: -0.07, swing: -3, echoOpen: { echo1: -0.07, echo2: -0.07 }, dots: -0.45, ball: 0.93, sy: 1.04, tail: -0.5 },
  kick: { open: 0.2, swing: 5, weight: 0.1, echoOpen: { echo1: -0.12, echo2: -0.42 }, dots: 1, dotStretch: 0.6, ball: 1.14, tail: 1, sy: 0.9 },
  rebound: { open: -0.05, swing: -2, echoOpen: { echo1: 0.05, echo2: -0.12 }, dots: -0.2, tail: -0.6, sy: 1.02 },
};
export default { pieces: () => clef.build({}), poses: () => Object.entries(POSES).map(([label, st]) => ({ label, pieces: clef.build(st) })) };
