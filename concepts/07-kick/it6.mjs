import { buildKick, DEF } from "./kit2.mjs";
const O = {
  swapL01: true, beaterRest: -12,
  F: [815, 250], waveC: [864, 250], RX: 112, RY: 200,
  hoopW: 54, railW: 42, shellW: 58, shellPow: 0.9, ballR: 46, shaftW: 23, spurW: 38,
  waves: [{ r: 150, w: 44, span: 50 }, { r: 230, w: 50, span: 46 }],
  spurs: [[116, [680, 568]], [64, [960, 568]]],
};
// attachment points for the sprouting pieces
const P = { ...DEF, ...O };
const B0 = P.F[0] - P.depth;
const ball0 = [B0 - P.RX - P.shellW / 2 - P.beaterGap - P.ballR, P.F[1] + 6];
const pivot = [ball0[0] + P.pivotLean, ball0[1] + P.pivotDrop];
const spurBase = ([a]) => [P.F[0] + (P.RX - 4) * Math.cos((a * Math.PI) / 180), P.F[1] + (P.RY - 4) * Math.sin((a * Math.PI) / 180)];

const centroid = (pts) => pts.reduce((a, [x, y]) => [a[0] + x / pts.length, a[1] + y / pts.length], [0, 0]);
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
const outBack = (t, k = 2.2) => 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2;
// per logo piece (L0,R0,L1,R1,L2,R2,L3,R3): [start, end, sprout base | null]
const T = [
  [0.3, 1.0, pivot], // L0 -> beater: dives into the pedal, springs up as the beater
  [0.0, 0.7, null], // R0 -> outer wave (just glides)
  [0.0, 0.8, null], // L1 -> shell
  [0.0, 0.65, null], // R1 -> inner wave
  [0.25, 1.0, spurBase(O.spurs[0])], // L2 -> near spur
  [0.05, 0.8, null], // R2 -> hoop right
  [0.05, 0.8, null], // L3 -> hoop left
  [0.25, 1.0, spurBase(O.spurs[1])], // R3 -> far spur
];
function transit(p, a, b, i) {
  const [s, e, base] = T[i];
  const q = clamp((p - s) / (e - s));
  const ca = centroid(a), cb = centroid(b);
  if (!base) {
    const t = ease(q);
    return a.map(([x, y], k) => [x + (b[k][0] - x) * t, y + (b[k][1] - y) * t]);
  }
  const MIN = 0.06;
  if (q < 0.5) {
    const t = ease(q / 0.5);
    const c = [ca[0] + (base[0] - ca[0]) * t, ca[1] + (base[1] - ca[1]) * t];
    const sc = 1 - (1 - MIN) * Math.sin((Math.PI / 2) * Math.min(1, (q / 0.5) * 1.15)) ** 0.8; // shrinks early, travels as a spark
    return a.map(([x, y]) => [c[0] + (x - ca[0]) * sc, c[1] + (y - ca[1]) * sc]);
  }
  const t = (q - 0.5) / 0.5;
  const sc = MIN + (1 - MIN) * outBack(t, 1.5);
  const m = ease(Math.min(1, t * 3.5)); // become the target shape while still tiny, then shoot out
  return a.map(([x, y], k) => {
    const lx = (x - ca[0]) * (1 - m) + (b[k][0] - base[0]) * m;
    const ly = (y - ca[1]) * (1 - m) + (b[k][1] - base[1]) * m;
    return [base[0] + lx * sc, base[1] + ly * sc];
  });
}
export const OPTS = O;
export default {
  pieces: () => buildKick(O),
  transit,
  poses: () => [
    { label: "rest", pieces: buildKick(O) },
    { label: "wind-up", pieces: buildKick(O, { beater: -30, squash: 0.94, stretch: 0.96, wave: -55, waveS: 0.72, waveW: 0.22 }) },
    { label: "KICK", pieces: buildKick(O, { beater: 19, head: 0.4, jump: 44, tilt: -6, stretch: 1.1, squash: 0.97, wave: 70, waveS: 1.2, waveW: 1.1 }) },
    { label: "rebound", pieces: buildKick(O, { beater: -2, head: -0.12, squash: 0.9, stretch: 1.06, wave: 120, waveS: 1.35, waveW: 0.6 }) },
  ],
};
