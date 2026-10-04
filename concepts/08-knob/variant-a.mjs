import { CX, brush, arc, swell, plateau, halfRing, radial, polar, dot, crankTransit } from "./lib.mjs";

/**
 * Variant A — "Dial + crescendo LEDs".
 * Knob = brush ring (L3/R3) + indicator line. Gauge = 5 crescent segments
 * sweeping 7:30 → 4:30 through the top, each fatter than the last (volume ramp).
 * Unlit segments collapse into dot ticks.
 */
const C = [CX, 318];
const A0 = 135;
const A1 = 405;
const N = 5;
const GAP = 9;
const SPAN = (A1 - A0 - GAP * (N - 1)) / N;
const RG = 228;
const W = [18, 28, 38, 50, 64];
const KR = 116;
const KW = 40;

function build({ pointer = A1, level = 1, flare = 0, kw = KW, rg = RG } = {}) {
  const segs = W.map((w, i) => {
    const a0 = A0 + i * (SPAN + GAP);
    const a1 = a0 + SPAN;
    const lit = Math.min(1, Math.max(0, level * N - i));
    if (lit <= 0.02) return dot(polar(C, rg, (a0 + a1) / 2), 7);
    const r = rg + flare * (10 + i * 8);
    const ww = w * (1 + flare * 0.35);
    return brush(arc(C, r, a0, a0 + SPAN * lit, 90), swell(ww, 0, 0.55));
  });
  const ring = (side) => halfRing(C, KR, side, 22, plateau(kw, 0.06));
  const ptr = radial(C, pointer, 18, KR - 26, swell(34, 0, 0.5));
  // logo order [L0,R0,L1,R1,L2,R2,L3,R3]; spatial: segs 0,1 on left, 2 top, 3,4 right
  return [
    { outline: segs[0], origin: C }, // L0
    { outline: segs[4], origin: C }, // R0
    { outline: segs[1], origin: C }, // L1
    { outline: segs[3], origin: C }, // R1
    { outline: segs[2], origin: C }, // L2
    { outline: ptr, origin: C }, // R2
    { outline: ring(180), origin: C }, // L3
    { outline: ring(0), origin: C }, // R3
  ];
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest · noon, 3/5", pieces: build({ pointer: 270, level: 0.6 }) },
    { label: "anticipate · wind back", pieces: build({ pointer: 150, level: 0.2 }) },
    { label: "kick · slam past max", pieces: build({ pointer: 52, level: 1, flare: 1 }) },
    { label: "rebound", pieces: build({ pointer: 30, level: 0.9, flare: 0.2 }) },
  ],
  transit: crankTransit(C, 90),
};
