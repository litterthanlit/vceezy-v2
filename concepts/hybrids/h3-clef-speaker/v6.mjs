import { make, hold } from "./core.mjs";
const M = make({ headR: 0.64, hole: { r: 0.4, e: [0.1, 0] }, capE: { rx: 0.37, ry: 0.37, e: [0.035, 0] }, dot: { len: 1.06, tail: 0.6, peak: 0.55 } });
const build = hold(M);
export const POSES = {
  rest: {},
  inhale: { sy: 1.05, tilt: -3, lift: -5, cone: -1, fire: -0.5, tail: -0.7 },
  KICK: { sy: 0.82, tilt: 3.5, lift: 16, cone: 1, fire: 1, tail: 1 },
  fly: { sy: 0.95, tilt: 1, lift: 4, cone: 0.3, fire: 1.45, tail: -0.5 },
  snap: { sy: 1.03, tilt: -1.5, lift: -4, cone: -0.45, fire: -0.3, tail: 0.4 },
};
export default { pieces: () => build(), poses: () => Object.entries(POSES).map(([label, q]) => ({ label, pieces: build(q) })) };
