import { buildKick } from "./kit2.mjs";
const O = { F: [780, 250], waveC: [825, 250], railW: 34, shellW: 54, shellPow: 0.9, ballR: 44, shaftW: 20, spurW: 34, spurs: [[122, [660, 568]], [62, [945, 568]]] };
export default {
  pieces: () => buildKick(O),
  poses: () => [
    { label: "rest", pieces: buildKick(O) },
    { label: "wind-up", pieces: buildKick(O, { beater: -42, squash: 0.94, stretch: 0.96, wave: -40, waveS: 0.6, waveW: 0.35 }) },
    { label: "KICK", pieces: buildKick(O, { beater: 7, head: 0.4, jump: 44, tilt: -6, stretch: 1.1, squash: 0.97, wave: 100, waveS: 1.25, waveW: 1.1 }) },
    { label: "rebound", pieces: buildKick(O, { beater: -14, head: -0.12, squash: 0.9, stretch: 1.06, wave: 170, waveS: 1.4, waveW: 0.6 }) },
  ],
};
