import { make, hold, makeTransit } from "./core.mjs";
const M = make({ fire: { flyDrho: 0.9, lamFly: 0.6 }, headR: 0.64, hole: { r: 0.41, e: [0.1, 0] }, capE: { rx: 0.35, ry: 0.35, e: [0.02, 0] }, dot: { len: 1.12, tail: 1.5, peak: 0.6 } });
const build = hold(M);
/** Hold parameters at time t (s) for a 120 bpm kick — what a runtime frame() computes. */
export function stateAt(t, bpm = 120) {
  const period = 60 / bpm;
  const tau = t % period; // since the kick
  const pre = period - tau; // until the next kick
  const coil = Math.exp(-pre / 0.07); // inhale just before the kick
  const hit = (1 - Math.exp(-tau / 0.012)) * Math.exp(-tau / 0.11) * Math.cos(2 * Math.PI * 3 * tau);
  const pos = Math.max(0, hit);
  const neg = Math.max(0, -hit);
  // the colon fires out as one ")" (f→1), keeps flying (f>1), then snaps back past rest
  const fire = 1.6 * (1 - Math.exp(-tau / 0.03)) * Math.exp(-((tau / 0.16) ** 4)) - 0.3 * Math.exp(-(((tau - 0.22) / 0.05) ** 2)) - 0.5 * coil;
  const pluck = (1 - Math.exp(-tau / 0.02)) * Math.exp(-tau / 0.3) * Math.cos(2 * Math.PI * 4 * tau);
  return {
    sy: 1 - 0.15 * pos + 0.05 * neg + 0.04 * coil,
    tilt: 4 * pos - 1.5 * neg - 2.5 * coil,
    lift: 18 * pos - 5 * neg - 5 * coil,
    dx: -20 * pos + 4 * neg + 6 * coil,
    cone: 1.5 * pos - 0.6 * neg - 1 * coil,
    fire,
    tail: pluck - 0.7 * coil,
  };
}
export const POSES = {
  rest: {},
  "inhale · cone sucks in": stateAt(0.49),
  "KICK · cone punches, colon fires": stateAt(0.03),
  "shockwave flies": stateAt(0.1),
  "snap back": stateAt(0.2),
};
const transit = makeTransit(M, {
  fA: 1.0,
  clock: 0.86,
  capH: -Math.PI / 2,
  pieces: {
    neck: { win: [0.02, 0.54], bend: -30, land: 0.5, shape: [0.05, 0.7] },
    top: { win: [0.02, 0.5], bend: -30, rot: -1, shape: [0.05, 0.7] },
    descent: { win: [0.06, 0.5], bend: 20, shape: [0.05, 0.7] },
    tail: { win: [0.06, 0.56], bend: 30, rot: -1, shape: [0.05, 0.72] },
    ring: { win: [0.04, 0.6], bend: 0 },
    cap: { win: [0.0, 0.42], bend: 0 },
    dotHi: { win: [0.0, 0.4], condense: [0.42, 0.8], bend: 30 },
    dotLo: { win: [0.04, 0.42], condense: [0.44, 0.82], bend: -20 },
  },
});
export default { build, pieces: () => build(), poses: () => Object.entries(POSES).map(([label, q]) => ({ label, pieces: build(q) })), transit };
