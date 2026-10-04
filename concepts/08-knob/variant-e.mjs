import { CX, brush, arc, swell, lean, polar, dot, slitHalf, crankTransit } from "./lib.mjs";

/**
 * Variant E — "Boost overflow". Solid dial cranked to max. The value track
 * round it is a run of logo crescents that swell as they climb; past noon the
 * meter overflows into nested outer crescents — the logo's own )))) bursting
 * out of the knob on the max side.
 */
const C = [CX - 52, 318];
const KR = 118;
const RG = 196;
// inner track: [a0, a1, width]
const TRACK = [
  [136, 186, 14],
  [196, 250, 24],
  [260, 318, 36],
  [328, 404, 52],
];
// overflow rows on the max side: [r, a0, a1, width]
const OVER = [
  [262, 296, 398, 40],
  [326, 310, 386, 30],
];

function build({ pointer = 405, level = 1, boost = 1, kickR = 0, wScale = 1 } = {}) {
  const track = TRACK.map(([a0, a1, w], i) => {
    const lit = Math.min(1, Math.max(0, level * TRACK.length - i));
    if (lit <= 0.02) return dot(polar(C, RG, (a0 + a1) / 2), 8);
    return brush(arc(C, RG, a0, a0 + (a1 - a0) * lit, 100), lean(w * wScale, 0.62, 0.6));
  });
  const over = OVER.map(([r, a0, a1, w], i) => {
    if (boost <= 0.02) return dot(polar(C, RG, (a0 + a1) / 2 + 20), 8);
    const rr = RG + (r - RG) * boost + kickR * (i + 1);
    const mid = (a0 + a1) / 2;
    const half = ((a1 - a0) / 2) * (0.4 + 0.6 * boost);
    return brush(arc(C, rr, mid - half, mid + half, 100), swell(w * Math.max(0.3, boost) * wScale, 0, 0.55));
  });
  const knob = (side) => slitHalf(C, KR, pointer, side, { r0: 30, r1: KR - 28, h: 14, eps: 12 });
  // logo order [L0,R0,L1,R1,L2,R2,L3,R3]
  return [
    { outline: track[0], origin: C }, // L0 — 7:30 tick
    { outline: over[1], origin: C }, // R0 — outermost overflow
    { outline: track[1], origin: C }, // L1
    { outline: over[0], origin: C }, // R1
    { outline: track[2], origin: C }, // L2 — top
    { outline: track[3], origin: C }, // R2 — max segment
    { outline: knob(1), origin: C }, // L3
    { outline: knob(-1), origin: C }, // R3
  ];
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest · noon, no boost", pieces: build({ pointer: 270, level: 0.62, boost: 0 }) },
    { label: "anticipate · wind back", pieces: build({ pointer: 150, level: 0.2, boost: 0 }) },
    { label: "kick · slam, overflow fires", pieces: build({ pointer: 62, level: 1, boost: 1, kickR: 34, wScale: 1.15 }) },
    { label: "rebound", pieces: build({ pointer: 30, level: 0.9, boost: 0.55 }) },
  ],
  transit: crankTransit(C, 90),
};
