import { buildKick } from "./kit2.mjs";
const O = {
  swapL01: true, beaterRest: -12,
  F: [815, 250], waveC: [862, 250], RX: 112, RY: 200,
  hoopW: 50, railW: 38, shellW: 56, shellPow: 0.9, ballR: 44, shaftW: 21, spurW: 36,
  spurs: [[114, [705, 568]], [62, [985, 568]]],
};
export default {
  pieces: () => buildKick(O),
  poses: () => [
    { label: "rest", pieces: buildKick(O) },
    { label: "wind-up", pieces: buildKick(O, { beater: -30, squash: 0.94, stretch: 0.96, wave: -40, waveS: 0.6, waveW: 0.35 }) },
    { label: "KICK", pieces: buildKick(O, { beater: 19, head: 0.4, jump: 44, tilt: -6, stretch: 1.1, squash: 0.97, wave: 70, waveS: 1.2, waveW: 1.1 }) },
    { label: "rebound", pieces: buildKick(O, { beater: -2, head: -0.12, squash: 0.9, stretch: 1.06, wave: 120, waveS: 1.35, waveW: 0.6 }) },
  ],
};
