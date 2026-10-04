import { CX, slitHalf, gauge, crankTransit } from "./lib.mjs";

/**
 * Variant C — "Spiral burst". Solid dial cranked to max; the gauge is a
 * segmented wedge that spirals OUTWARD as it climbs, so the meter looks like
 * it is breaking out of its track at the top end.
 */
const C = [CX - 18, 300];
const KR = 122;

function build({ pointer = 405, level = 1, flare = 0 } = {}) {
  const segs = gauge(C, { n: 6, gap: 7, r: (u) => 196 + 70 * u ** 1.4, w: (u) => 10 + 64 * u ** 1.15, tau: 0.16, pow: 0.5, level, flare: (i, u) => flare * 50 * u * u });
  const knob = (side) => slitHalf(C, KR, pointer, side, { r0: 32, r1: KR - 28, h: 14, eps: 12 });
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
    { label: "kick · slam past max", pieces: build({ pointer: 62, level: 1, flare: 1 }) },
    { label: "rebound", pieces: build({ pointer: 28, level: 0.85 }) },
  ],
  transit: crankTransit(C, 90),
};
