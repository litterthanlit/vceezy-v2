import { make, hold } from "./core.mjs";
// 3/4 cone: the mouth is an ellipse turned toward the dots, the cap sunk behind it
const M = make({
  headR: 0.64,
  outer: { rx: 0.62, ry: 0.66 },
  hole: { rx: 0.3, ry: 0.44, e: [0.17, -0.01] },
  capE: { rx: 0.17, ry: 0.27, e: [0.1, -0.01] },
  dot: { len: 1.0, tail: 0.7 },
  fire: { lam: 1.45, w: 0.22, drho: 0.7 },
});
const build = hold(M);
export const POSES = {
  rest: {},
  inhale: { sy: 1.04, tilt: -3, lift: -4, cone: -1, fire: -0.45, tail: -0.7 },
  kick: { sy: 0.84, tilt: 3, lift: 14, cone: 1, fire: 1, tail: 1 },
  snap: { sy: 1.03, tilt: -1.5, lift: -4, cone: -0.4, fire: -0.3, tail: -0.6 },
};
export default {
  pieces: () => build(),
  poses: () => Object.entries(POSES).map(([label, q]) => ({ label, pieces: build(q) })),
};
