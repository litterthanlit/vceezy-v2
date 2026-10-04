import { brush, arc, swell, polar, dot, slitHalf, polarTransit, transform } from "./lib.mjs";

/**
 * Bass boost knob (final).
 * A solid dial cranked to max. The value track round it is a run of logo
 * crescents that swell as they climb; at the top end the meter overflows into
 * nested outer crescents — the logo's own ))) blasting out of the knob.
 */
const C = [588, 322];
const KR = 114;
const RG = 200;
const AXIS = -8; // centre angle of the overflow stack (slightly rising)
// inner track: [a0, a1, width]
const TRACK = [
  [136, 186, 21],
  [195, 244, 30],
  [253, 304, 40],
  [AXIS - 38, AXIS + 38, 54],
];
// overflow rows: [r, halfSpan, width]
const OVER = [
  [272, 48, 44],
  [336, 41, 34],
];
const S = 1.08; // global scale about C (sized for the navbar read)
const HIDE_R = 58; // overflow crescents tuck inside the knob at rest

function build({ pointer = 405, level = 1, boost = 1, kickR = 0, wScale = 1, overW = 1, overSpan = 1, knobR = KR, axis = AXIS } = {}) {
  const track = TRACK.map(([a0, a1, w], i) => {
    const lit = Math.min(1, Math.max(0, level * TRACK.length - i));
    if (lit <= 0.02) return dot(polar(C, RG, (a0 + a1) / 2), 9);
    return brush(arc(C, RG, a0, a0 + (a1 - a0) * lit, 100), swell(w * wScale, 0, 0.55));
  });
  const over = OVER.map(([r, half, w], i) => {
    const rr = HIDE_R + (r + kickR * (i + 1) - HIDE_R) * boost;
    const h = half * overSpan * (0.45 + 0.55 * boost);
    return brush(arc(C, rr, axis - h, axis + h, 100), swell(w * wScale * overW * (0.45 + 0.55 * boost), 0, 0.55));
  });
  const knob = (side) => slitHalf(C, knobR, pointer, side, { r0: 30, r1: knobR - 24, h: 15, eps: 12 });
  // logo order [L0,R0,L1,R1,L2,R2,L3,R3]
  return scaled([
    { outline: track[0], origin: C }, // L0 — 7:30 tick
    { outline: over[1], origin: C }, // R0 — outermost overflow (logo's outermost right arc stays outermost)
    { outline: track[1], origin: C }, // L1
    { outline: over[0], origin: C }, // R1
    { outline: track[2], origin: C }, // L2 — top
    { outline: track[3], origin: C }, // R2 — max segment
    { outline: knob(1), origin: C }, // L3 — knob half
    { outline: knob(-1), origin: C }, // R3 — knob half
  ]);
}

const scaled = (pieces) => pieces.map((p) => ({ ...p, outline: transform(p.outline, { origin: C, scale: S }) }));

export { build, C };
export default {
  pieces: () => build(),
  poses: () => [
    { label: "between kicks · falls back to 1 o'clock", pieces: build({ pointer: 300, level: 0.7, boost: 0 }) },
    { label: "anticipate · winds back, waves sucked in", pieces: build({ pointer: 158, level: 0.22, boost: 0, knobR: 106 }) },
    { label: "kick · slams past max, overflow fires", pieces: build({ pointer: 68, level: 1, boost: 1, kickR: 22, wScale: 1.18, knobR: 126 }) },
    { label: "rebound · waves roll out, needle settles", pieces: build({ pointer: 30, level: 0.95, boost: 1, kickR: 16, overW: 0.6, overSpan: 0.95 }) },
  ],
  // Knob forms first (spinning like it is being cranked), then the meter
  // sweeps up crescent by crescent, and the overflow fires last.
  transit: polarTransit(C, {
    stagger: 0.35,
    order: (i) => [0.18, 1, 0.36, 0.86, 0.54, 0.7, 0, 0][i],
    extra: () => 0,
    linear: (i) => i >= 6,
    spin: () => 140,
  }),
};
