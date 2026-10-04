// Iteration 2: parametric build + poses + custom transit.
import { C, D, polar, clamp01, smooth, lerp, frac, moon, ringW, loopRing, ringHalf, disc, polarMorph, correspond, centroid, transform } from "./lib.mjs";

export const LOOK = {
  frame: { Rm: 206, w: 22, gapDeg: 2.5, tipDeg: 20, lugAt: [45, 135, 225, 315], lugR: 222, lugRho: 24, fillet: 14 },
  sur: { R: 186, w: [18, 68], light: 225, ov: 16 },
  capR: 72,
  // wave conveyor: values at ages 0, 0.25 (inner rest), 0.75 (outer rest), 1
  track: { age: [0, 0.25, 0.75, 0.9, 1], R: [232, 286, 360, 410, 450], a: [44, 36, 30, 26, 22], T: [0, 46, 52, 44, 0] },
  rest: [0.25, 0.75], // inner, outer
};

// monotone-ish piecewise smooth lookup through keyframes
function track(key, a, o = LOOK) {
  const A = o.track.age;
  const V = o.track[key];
  const x = clamp01(a);
  let i = 0;
  while (i < A.length - 2 && x > A[i + 1]) i++;
  const u = (x - A[i]) / (A[i + 1] - A[i]);
  if (key === "T") {
    // swell up fast after birth, hold, then thin away
    if (i === 0) return lerp(V[0], V[1], Math.sin((Math.PI / 2) * u));
    if (i === A.length - 2) return lerp(V[i], V[i + 1], u * u);
  }
  if (key === "R") {
    // keep moving: velocity continuous-ish through the rest ages (cubic Hermite with average slopes)
    const m = (j) => {
      const j0 = Math.max(0, j - 1);
      const j1 = Math.min(A.length - 1, j + 1);
      return (V[j1] - V[j0]) / (A[j1] - A[j0]);
    };
    const h = A[i + 1] - A[i];
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * V[i] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * V[i + 1] + (u3 - u2) * h * m(i + 1);
  }
  return lerp(V[i], V[i + 1], smooth(u));
}

export const wave = (age, side, airW = 1, o = LOOK) => moon(track("R", age, o), track("a", age, o), track("T", age, o) * airW, side);

/**
 * State: push (cone excursion, + = out), scale (driver jolt), phi (wave
 * conveyor phase, +0.5 per beat, only increases), airW (wave weight), swing
 * (light direction offset, deg).
 */
export function build(state = {}, o = LOOK) {
  const { push = 0, scale = 1, phi = 0, airW = 1, swing = 0 } = state;
  const kick = Math.max(push, 0);
  const suck = Math.max(-push, 0);
  const f = o.frame;
  const frame = (side) =>
    transform(ringHalf(side, { Rm: f.Rm, w: f.w, gapDeg: f.gapDeg, tipDeg: f.tipDeg, lugs: f.lugAt, lugR: f.lugR, lugRho: f.lugRho, fillet: f.fillet }), { origin: C, scale });
  const deep = 1 - 0.45 * kick + 0.35 * suck;
  const sw = [o.sur.w[0] * Math.sqrt(deep), o.sur.w[1] * deep];
  const sur = transform(loopRing(o.sur.R, (a) => ringW(a, o.sur.light + swing, sw), o.sur.light + swing, o.sur.ov), { origin: C, scale });
  const cap = disc(o.capR * scale * (1 + 0.42 * kick - 0.3 * suck));
  const ageIn = frac(o.rest[0] + phi + 1e-9);
  const ageOut = frac(o.rest[1] + phi + 1e-9);
  // logo order: [L0, R0, L1, R1, L2, R2, L3, R3]
  return [
    { outline: wave(ageOut, 180, airW, o), origin: C, meta: { role: "wave", slot: 1 } },
    { outline: wave(ageOut, 0, airW, o), origin: C, meta: { role: "wave", slot: 1 } },
    { outline: wave(ageIn, 180, airW, o), origin: C, meta: { role: "wave", slot: 0 } },
    { outline: wave(ageIn, 0, airW, o), origin: C, meta: { role: "wave", slot: 0 } },
    { outline: frame(-1), origin: C, meta: { role: "frame" } },
    { outline: frame(1), origin: C, meta: { role: "frame" } },
    { outline: sur, origin: C, meta: { role: "surround" } },
    { outline: cap, origin: C, meta: { role: "cap" } },
  ];
}

export const POSES = {
  rest: {},
  inhale: { push: -0.6, scale: 0.965, phi: 0.04, airW: 1 },
  kick: { push: 1, scale: 1.05, phi: 0.2, airW: 1.45, swing: -12 },
  rebound: { push: -0.2, scale: 0.99, phi: 0.36, airW: 0.95, swing: 6 },
};

const KEYS = [
  [0, POSES.rest],
  [0.16, POSES.inhale],
  [0.26, POSES.kick],
  [0.46, POSES.rebound],
  [1, { phi: 0.5 }],
];
export function stateAt(t) {
  const beat = Math.floor(t);
  const u = t - beat;
  let i = 0;
  while (i < KEYS.length - 2 && u >= KEYS[i + 1][0]) i++;
  const [t0, s0] = KEYS[i];
  const [t1, s1] = KEYS[i + 1];
  const e = smooth((u - t0) / (t1 - t0));
  const out = {};
  for (const [k, dv] of [["push", 0], ["scale", 1], ["phi", 0], ["airW", 1], ["swing", 0]]) out[k] = lerp(s0[k] ?? dv, s1[k] ?? dv, e);
  out.phi += beat * 0.5;
  return out;
}

export const pieces = (state) => build(state);

// ---- transit -------------------------------------------------------------------
// The logo's waves glide in onto the driver's flanks (polar sweep, so arcs
// swing instead of cutting chords) and get sucked in a touch as the speaker
// inhales; the middle arcs bend into the basket and sprout their lugs; the two
// innermost crescents are swallowed into the centre... and the driver BURSTS
// out of that point: surround ring blasting outward, cap punching last, the
// waves kicked back out to their place.
const win = (p, [a, b]) => smooth((p - a) / (b - a));
const bump = (p, a, b) => (p <= a || p >= b ? 0 : Math.sin((Math.PI * (p - a)) / (b - a)) ** 2);
export const TIMING = {
  waves: [0.0, 0.62],
  frame: [0.12, 0.78],
  sink: [0.0, 0.38],
  burst: [0.4, 0.92],
  pop: [0.5, 1.0],
  burstOver: 0.12,
  popOver: 0.32,
  inhale: 0.12, // waves sucked in by this much around the burst
};
export function makeTransit(T = TIMING) {
  const cache = new Map();
  return (pIn, a, b, i) => {
    const p = clamp01(pIn);
    if (p >= 1) return b;
    if (!cache.has(i)) {
      if (i <= 5) cache.set(i, { morph: polarMorph(a, correspond(a, b)) });
      else cache.set(i, { ca: centroid(a) });
    }
    const st = cache.get(i);
    if (i <= 3) {
      const s = 1 - T.inhale * bump(p, 0.3, 0.72) + 0.04 * bump(p, 0.7, 1);
      return transform(st.morph(win(p, T.waves)), { origin: C, scale: s });
    }
    if (i <= 5) return transform(st.morph(win(p, T.frame)), { origin: C, scale: 1 - 0.05 * bump(p, 0.3, 0.7) + 0.03 * bump(p, 0.68, 1) });
    // innermost pair: swallowed into the centre, then burst back out as surround / cap
    const [w0, over] = i === 6 ? [T.burst, T.burstOver] : [T.pop, T.popOver];
    if (p < w0[0]) {
      const g = win(p, T.sink);
      const k = Math.max(0.015, 1 - g);
      return transform(a, { origin: st.ca, scale: k, rotate: (i === 6 ? -1 : 1) * 160 * g, dx: (C[0] - st.ca[0]) * g, dy: (C[1] - st.ca[1]) * g });
    }
    const g = win(p, w0);
    return transform(b, { origin: C, scale: Math.max(0.015, g + over * Math.sin(Math.PI * g)) });
  };
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build(POSES.rest) },
    { label: "inhale", pieces: build(POSES.inhale) },
    { label: "KICK", pieces: build(POSES.kick) },
    { label: "rebound", pieces: build(POSES.rebound) },
  ],
  transit: makeTransit(),
};
