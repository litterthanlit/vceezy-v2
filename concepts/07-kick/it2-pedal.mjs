import { buildKick } from "./kit2.mjs";
const O = { mode: "pedal", F: [880, 250], waveC: [925, 250], spurs: [[124, [765, 568]], [60, [1040, 568]]] };
export default {
  pieces: () => buildKick(O),
  poses: () => [
    { label: "rest", pieces: buildKick(O) },
    { label: "wind-up", pieces: buildKick(O, { beater: -40, foot: -10, squash: 0.95, wave: -70, waveS: 0.8 }) },
    { label: "KICK", pieces: buildKick(O, { beater: 6, foot: 5, head: 0.35, jump: 40, tilt: -5, stretch: 1.08, wave: 110, waveS: 1.25 }) },
    { label: "rebound", pieces: buildKick(O, { beater: -12, head: -0.1, squash: 0.9, stretch: 1.05, wave: 200, waveS: 1.45 }) },
  ],
};
