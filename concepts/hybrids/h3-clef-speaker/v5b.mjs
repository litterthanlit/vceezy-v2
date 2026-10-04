import { make, hold } from "./core.mjs";
const M = make({ headR: 0.64, hole: { r: 0.41, e: [0.09, 0] }, capE: { rx: 0.39, ry: 0.39, e: [0.05, 0] }, dot: { len: 1.0, tail: 0.7 }, fire: { lam: 1.45, w: 0.22, drho: 0.7 } });
const build = hold(M);
export const POSES = {
  rest: {},
  inhale: { sy: 1.04, tilt: -3, lift: -4, cone: -1, fire: -0.45, tail: -0.7 },
  kick: { sy: 0.84, tilt: 3, lift: 14, cone: 1, fire: 1, tail: 1 },
  snap: { sy: 1.03, tilt: -1.5, lift: -4, cone: -0.4, fire: -0.3, tail: -0.6 },
};
export default { pieces: () => build(), poses: () => Object.entries(POSES).map(([label, q]) => ({ label, pieces: build(q) })) };
