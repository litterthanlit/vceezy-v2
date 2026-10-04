import { CX, brush, arc, swell, polar, dot, slitHalf, crankTransit } from "./lib.mjs";

/**
 * Variant B — "Solid dial + LED crescendo".
 * Knob = solid disc (L3/R3 close into it) with a floating negative slit as the
 * pointer, cranked to max. Gauge = 6 crescents 7:30 → 4:30, each fatter than
 * the last. Unlit LEDs collapse into dot ticks.
 */
const C = [CX, 322];
const A0 = 135;
const A1 = 405;
const N = 6;
const GAP = 8;
const SPAN = (A1 - A0 - GAP * (N - 1)) / N;
const RG = 226;
const W = [14, 22, 31, 41, 52, 64];
const KR = 128;

function build({ pointer = A1, level = 1, flare = 0, rg = RG } = {}) {
  const segs = W.map((w, i) => {
    const a0 = A0 + i * (SPAN + GAP);
    const lit = Math.min(1, Math.max(0, level * N - i));
    if (lit <= 0.02) return dot(polar(C, rg, a0 + SPAN / 2), 8);
    const r = rg + flare * (6 + i * 7);
    return brush(arc(C, r, a0, a0 + SPAN * lit, 90), swell(w * (1 + flare * 0.3), 0, 0.55));
  });
  const knob = (side) => slitHalf(C, KR, pointer, side, { r0: 34, r1: KR - 30, h: 14, eps: 12 });
  return [
    { outline: segs[0], origin: C }, // L0
    { outline: segs[5], origin: C }, // R0
    { outline: segs[1], origin: C }, // L1
    { outline: segs[4], origin: C }, // R1
    { outline: segs[2], origin: C }, // L2
    { outline: segs[3], origin: C }, // R2
    { outline: knob(1), origin: C }, // L3
    { outline: knob(-1), origin: C }, // R3
  ];
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest · noon", pieces: build({ pointer: 270, level: 0.5 }) },
    { label: "anticipate · wind back", pieces: build({ pointer: 150, level: 0.12 }) },
    { label: "kick · slam past max", pieces: build({ pointer: 60, level: 1, flare: 1 }) },
    { label: "rebound", pieces: build({ pointer: 28, level: 0.85, flare: 0.15 }) },
  ],
  transit: crankTransit(C, 90),
};
