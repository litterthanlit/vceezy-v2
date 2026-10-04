import { make, hold, makeTransit } from "./core.mjs";
const M = make({ Y: [40, 556], pump: { outK: 0.2, inK: 0.2, ring: 0.04 }, fire: { flyDrho: 0.9, lamFly: 0.45 }, headR: 0.64, hole: { r: 0.41, e: [0.1, 0] }, capE: { rx: 0.35, ry: 0.35, e: [0.02, 0] }, dot: { len: 1.12, tail: 1.5, peak: 0.6 } });
const build = hold(M);
/** Hold parameters at time t (s) for a 120 bpm kick — what a runtime frame() computes. */
export function stateAt(t, bpm = 120) {
  const period = 60 / bpm;
  const tau = t % period; // since the kick
  const pre = period - tau; // until the next kick
  const coil = Math.exp(-pre / 0.07); // inhale just before the kick
  // the punch (normalised to peak at 1 at ~25 ms), ringing once
  const hit = ((1 - Math.exp(-tau / 0.012)) * Math.exp(-tau / 0.11) * Math.cos(2 * Math.PI * 3 * tau)) / 0.62;
  const pos = Math.max(0, hit);
  const neg = Math.max(0, -hit);
  // the colon fires out as one ")" (f→1), keeps flying (f>1), then snaps back past rest
  const fire = 1.6 * (1 - Math.exp(-tau / 0.022)) * Math.exp(-((tau / 0.16) ** 4)) - 0.3 * Math.exp(-(((tau - 0.22) / 0.05) ** 2)) - 0.5 * coil;
  const pluck = (1 - Math.exp(-tau / 0.02)) * Math.exp(-tau / 0.3) * Math.cos(2 * Math.PI * 4 * tau);
  return {
    sy: 1 - 0.12 * pos + 0.04 * neg + 0.04 * coil,
    tilt: 3.5 * pos - 1.5 * neg - 2.5 * coil,
    lift: 14 * pos - 4 * neg - 5 * coil,
    dx: -16 * pos + 4 * neg + 6 * coil,
    cone: 1.3 * pos - 0.5 * neg - 1 * coil,
    fire,
    tail: pluck - 0.7 * coil,
  };
}
export const POSES = {
  "inhale": stateAt(0.49),
  "KICK": stateAt(0.03),
  "shockwave": stateAt(0.1),
  "snap back": stateAt(0.2),
};
const transit = makeTransit(M, {
  fA: 1.0,
  clock: 0.92,
  capH: -Math.PI / 2,
  pieces: {
    // right side first: the outer waves restack into one shockwave, the inner ones swing into the curl…
    dotHi: { win: [0.0, 0.34], condense: [0.5, 0.86], bend: 30 },
    dotLo: { win: [0.03, 0.36], condense: [0.52, 0.88], bend: -20 },
    descent: { win: [0.04, 0.44], bend: 20, shape: [0.05, 0.7] },
    top: { win: [0.06, 0.48], bend: -30, rot: -1, shape: [0.05, 0.7] },
    // …then the left side folds into the speaker: the "(" closes round the dust cap
    cap: { win: [0.14, 0.5], bend: 0, seed: 0.5 },
    ring: { win: [0.14, 0.62], bend: 0 },
    tail: { win: [0.12, 0.6], bend: 30, rot: -1, shape: [0.05, 0.72] },
    neck: { win: [0.16, 0.62], bend: -30, land: 0.5, shape: [0.05, 0.7] },
  },
});
export default { build, pieces: () => build(), poses: () => Object.entries(POSES).map(([label, q]) => ({ label, pieces: build(q) })), transit };
