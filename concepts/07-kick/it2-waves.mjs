import { buildKick } from "./kit2.mjs";
const O = { F: [780, 250], waveC: [825, 250], spurs: [[124, [665, 568]], [60, [940, 568]]] };
export default {
  pieces: () => buildKick(O),
  poses: () => [
    { label: "rest", pieces: buildKick(O) },
    { label: "wind-up", pieces: buildKick(O, { beater: -40, squash: 0.95, stretch: 0.97, wave: -70, waveS: 0.8, waveW: 0.6 }) },
    { label: "KICK", pieces: buildKick(O, { beater: 6, head: 0.35, jump: 40, tilt: -5, stretch: 1.08, squash: 0.97, wave: 110, waveS: 1.25 }) },
    { label: "rebound", pieces: buildKick(O, { beater: -12, head: -0.1, squash: 0.9, stretch: 1.05, wave: 200, waveS: 1.45, waveW: 0.7 }) },
  ],
};
