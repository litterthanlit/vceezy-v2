import { CX, slitHalf, gauge, crankTransit } from "./lib.mjs";

/** Variant B2 — solid dial + one continuous wedge ramp, broken into 6 dashes. */
const C = [CX, 318];
const KR = 128;

function build({ pointer = 405, level = 1, flare = 0 } = {}) {
  const segs = gauge(C, { n: 6, gap: 6, r: () => 222, w: (u) => 10 + 62 * u ** 1.1, tau: 0.16, pow: 0.5, level, flare: (i, u) => flare * 40 * u * u });
  const knob = (side) => slitHalf(C, KR, pointer, side, { r0: 34, r1: KR - 30, h: 14, eps: 12 });
  return [
    { outline: segs[0], origin: C }, { outline: segs[5], origin: C },
    { outline: segs[1], origin: C }, { outline: segs[4], origin: C },
    { outline: segs[2], origin: C }, { outline: segs[3], origin: C },
    { outline: knob(1), origin: C }, { outline: knob(-1), origin: C },
  ];
}
export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest · noon", pieces: build({ pointer: 270, level: 0.5 }) },
    { label: "anticipate · wind back", pieces: build({ pointer: 150, level: 0.12 }) },
    { label: "kick · slam past max", pieces: build({ pointer: 60, level: 1, flare: 1 }) },
    { label: "rebound", pieces: build({ pointer: 28, level: 0.85 }) },
  ],
  transit: crankTransit(C, 90),
};
