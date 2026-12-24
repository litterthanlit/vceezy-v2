import { CX, CY, SPATIAL, curve, line, sampleEdges } from "../morph-kit.mjs";

/**
 * Kick: one 808 hit read left to right in time. The pitch falls, so every half
 * cycle is wider than the last; the level dies, so every one is lower. Eight
 * half cycles, eight pieces: a spike that relaxes into a long, low swell.
 */
const X0 = 47;
const X1 = 1287;
/** Each half cycle lasts this much longer than the one before: the pitch drop. */
const FALL = 1.32;
/** Height of the first half cycle, and what each next one keeps of it: the decay. */
const PEAK = 252;
const DECAY = 0.72;
/** Half thickness of the line the wave stands on, which is all silence leaves. */
const SPINE = 2.5;

export default function kick() {
  const first = (X1 - X0) * ((FALL - 1) / (FALL ** 8 - 1));
  const pieces = [];
  for (let n = 0; n < 8; n++) {
    const a = X0 + (first * (FALL ** n - 1)) / (FALL - 1);
    const b = a + first * FALL ** n;
    const up = n % 2 ? 1 : -1;
    const lobe = (u) => [a + (b - a) * u, CY + up * (SPINE + PEAK * DECAY ** n * Math.sin(Math.PI * u))];
    const base = CY - up * SPINE;
    pieces[SPATIAL[n]] = {
      outline: sampleEdges([curve(lobe), line(lobe(1), [b, base]), line([b, base], [a, base]), line([a, base], lobe(0))]),
      origin: [CX, CY],
      sampled: true,
      meta: { n, x0: X0, x1: X1, spine: SPINE },
    };
  }
  return pieces;
}
