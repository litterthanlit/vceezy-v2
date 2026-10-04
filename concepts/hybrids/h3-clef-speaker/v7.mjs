import { make, hold, makeTransit } from "./core.mjs";
const M = make({ headR: 0.64, hole: { r: 0.4, e: [0.1, 0] }, capE: { rx: 0.37, ry: 0.37, e: [0.035, 0] }, dot: { len: 1.12, tail: 1.5, peak: 0.6 } });
const build = hold(M);
export const POSES = {
  rest: {},
  inhale: { sy: 1.04, tilt: -2.5, lift: -5, dx: 6, cone: -1, fire: -0.5, tail: -0.7 },
  KICK: { sy: 0.9, tilt: 3, lift: 12, dx: -14, cone: 1, fire: 1, tail: 1 },
  fly: { sy: 0.97, tilt: 1, lift: 4, dx: -4, cone: 0.3, fire: 1.45, tail: -0.5 },
  snap: { sy: 1.03, tilt: -1.5, lift: -4, dx: 3, cone: -0.45, fire: -0.3, tail: 0.4 },
};
const transit = makeTransit(M, {
  fA: 1.0,
  clock: 0.86,
  capH: -Math.PI / 2,
  pieces: {
    neck: { win: [0.06, 0.58], bend: -30, land: 0.6 },
    top: { win: [0.02, 0.5], bend: -30, rot: -1 },
    descent: { win: [0.08, 0.56], bend: 20 },
    tail: { win: [0.06, 0.62], bend: 30, rot: -1 },
    ring: { win: [0.04, 0.62], bend: 0 },
    cap: { win: [0.0, 0.42], bend: 0 },
    dotHi: { win: [0.0, 0.4], condense: [0.4, 0.78], bend: 30 },
    dotLo: { win: [0.04, 0.42], condense: [0.42, 0.8], bend: -20 },
  },
});
export default { pieces: () => build(), poses: () => Object.entries(POSES).map(([label, q]) => ({ label, pieces: build(q) })), transit };
