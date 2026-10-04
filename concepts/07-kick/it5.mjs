import { buildKick } from "./kit2.mjs";
const O = {
  swapL01: true, beaterRest: -12,
  F: [815, 250], waveC: [862, 250], RX: 112, RY: 200,
  hoopW: 50, railW: 38, shellW: 56, shellPow: 0.9, ballR: 44, shaftW: 21, spurW: 34,
  spurs: [[116, [680, 568]], [64, [960, 568]]],
};
const centroid = (pts) => pts.reduce((a, [x, y]) => [a[0] + x / pts.length, a[1] + y / pts.length], [0, 0]);
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
// [start, end, swirl°, arc lift] per logo piece; order L0,R0,L1,R1,L2,R2,L3,R3
const T = [
  [0.25, 1.0, -70, -60], // L0 -> beater (swings in last)
  [0.0, 0.75, 0, 0], // R0 -> outer wave
  [0.0, 0.85, 20, -30], // L1 -> shell
  [0.0, 0.7, 0, 0], // R1 -> inner wave
  [0.2, 1.0, 35, 40], // L2 -> near spur
  [0.05, 0.85, -20, -20], // R2 -> hoop right half
  [0.05, 0.85, 25, -20], // L3 -> hoop left half
  [0.2, 1.0, -35, 40], // R3 -> far spur
];
function transit(p, a, b, i) {
  const [s, e, sw, lift] = T[i];
  const q = ease(clamp((p - s) / (e - s)));
  const ca = centroid(a), cb = centroid(b);
  const bump = Math.sin(Math.PI * q);
  const c = [ca[0] + (cb[0] - ca[0]) * q, ca[1] + (cb[1] - ca[1]) * q + lift * bump];
  const ang = (sw * bump * Math.PI) / 180;
  const co = Math.cos(ang), si = Math.sin(ang);
  return a.map(([x, y], k) => {
    const lx = x - ca[0] + (b[k][0] - cb[0] - (x - ca[0])) * q;
    const ly = y - ca[1] + (b[k][1] - cb[1] - (y - ca[1])) * q;
    return [c[0] + lx * co - ly * si, c[1] + lx * si + ly * co];
  });
}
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
