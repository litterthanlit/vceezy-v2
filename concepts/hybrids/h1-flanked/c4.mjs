// Iteration 4: l4 lugs + wider frame gap, no-spin sink, harder kick.
import { C, polar, clamp01, smooth, lerp, frac, crescent, ringW, loopRing, ringHalf, ringHalfSeamless, disc, polarMorph, correspond, centroid, transform } from "./lib.mjs";

export const LOOK = {
  frame: { Rm: 206, w: 22, seamless: true, over: 6, gapDeg: 2.5, tipDeg: 20, lugAt: [45, 135, 225, 315], lugR: 210, lugRho: 32, fillet: 34 },
  sur: { R: 182, w: [18, 68], light: 225, ov: 16 },
  capR: 72,
  capShift: 0.5, // fraction of the surround's eccentricity the cap follows toward the light
  // wave conveyor: values at ages 0 (born on the frame), 0.25 (inner rest), 0.75 (outer rest), 0.9, 1 (gone)
  track: {
    age: [0, 0.25, 0.75, 0.9, 1],
    X: [228, 290, 362, 410, 450], // apex distance from the centre
    rho: [228, 210, 252, 280, 300], // own radius of curvature (born concentric with the basket)
    a: [52, 50, 47, 42, 36], // half-span on its own circle
    T: [0, 48, 54, 46, 0],
  },
  rest: [0.25, 0.75],
};

function track(key, a, o = LOOK) {
  const A = o.track.age;
  const V = o.track[key];
  const x = clamp01(a);
  let i = 0;
  while (i < A.length - 2 && x > A[i + 1]) i++;
  const u = (x - A[i]) / (A[i + 1] - A[i]);
  if (key === "T") {
    if (i === 0) return lerp(V[0], V[1], Math.sin((Math.PI / 2) * u));
    if (i === A.length - 2) return lerp(V[i], V[i + 1], u * u);
    return lerp(V[i], V[i + 1], smooth(u));
  }
  // cubic Hermite with averaged slopes: keeps moving through the rest ages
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

export const wave = (age, side, airW = 1, o = LOOK) => crescent(track("X", age, o), track("rho", age, o), track("a", age, o), track("T", age, o) * airW, side);

export function build(state = {}, o = LOOK) {
  const { push = 0, scale = 1, phi = 0, airW = 1, swing = 0 } = state;
  const kick = Math.max(push, 0);
  const suck = Math.max(-push, 0);
  const f = o.frame;
  const half = (side) =>
    f.seamless
      ? ringHalfSeamless(side, { Rm: f.Rm, w: f.w, over: f.over, lugs: f.lugAt, lugR: f.lugR, lugRho: f.lugRho, fillet: f.fillet })
      : ringHalf(side, { Rm: f.Rm, w: f.w, gapDeg: f.gapDeg, tipDeg: f.tipDeg, lugs: f.lugAt, lugR: f.lugR, lugRho: f.lugRho, fillet: f.fillet });
  const frame = (side) => transform(half(side), { origin: C, scale });
  const deep = 1 - 0.45 * kick + 0.35 * suck;
  const light = o.sur.light + swing;
  const sw = [o.sur.w[0] * Math.sqrt(deep), o.sur.w[1] * deep];
  const sur = transform(loopRing(o.sur.R, (a) => ringW(a, light, sw), light, o.sur.ov), { origin: C, scale });
  // cone opening is eccentric (thin lit roll): centre the cap in it, partly
  const ecc = ((sw[1] - sw[0]) / 2) * o.capShift * scale;
  const capC = polar(ecc, light);
  const cap = disc(o.capR * scale * (1 + 0.42 * kick - 0.3 * suck), capC);
  const ageIn = frac(o.rest[0] + phi + 1e-9);
  const ageOut = frac(o.rest[1] + phi + 1e-9);
  return [
    { outline: wave(ageOut, 180, airW, o), origin: C, meta: { role: "wave", slot: 1 } },
    { outline: wave(ageOut, 0, airW, o), origin: C, meta: { role: "wave", slot: 1 } },
    { outline: wave(ageIn, 180, airW, o), origin: C, meta: { role: "wave", slot: 0 } },
    { outline: wave(ageIn, 0, airW, o), origin: C, meta: { role: "wave", slot: 0 } },
    { outline: frame(-1), origin: C, meta: { role: "frame" } },
    { outline: frame(1), origin: C, meta: { role: "frame" } },
    { outline: sur, origin: C, meta: { role: "surround" } },
    { outline: cap, origin: capC, meta: { role: "cap" } },
  ];
}

export const POSES = {
  rest: {},
  inhale: { push: -0.8, scale: 0.955, phi: 0.04, airW: 1 },
  kick: { push: 1.15, scale: 1.07, phi: 0.2, airW: 1.5, swing: -14 },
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
const win = (p, [a, b]) => smooth((p - a) / (b - a));
const bump = (p, a, b) => (p <= a || p >= b ? 0 : Math.sin((Math.PI * (p - a)) / (b - a)) ** 2);
export const TIMING = {
  waves: [0.0, 0.66],
  frame: [0.0, 0.66],
  sink: [0.0, 0.36],
  burst: [0.38, 0.9],
  pop: [0.5, 1.0],
  burstOver: 0.12,
  popOver: 0.32,
  inhale: 0.06,
  part: 0.08,
  spin: 0,
};
export function makeTransit(T = TIMING) {
  const cache = new Map();
  return (pIn, a, b, i) => {
    const p = clamp01(pIn);
    if (p >= 1) return b;
    if (!cache.has(i)) {
      if (i <= 5) cache.set(i, { morph: polarMorph(a, correspond(a, b)) });
      else cache.set(i, { ca: centroid(a), cb: centroid(b) });
    }
    const st = cache.get(i);
    const breathe = 1 - T.inhale * bump(p, 0.28, 0.7) + 0.04 * bump(p, 0.68, 1);
    // waves part outward while the basket forms (no tip collisions), then get sucked in and kicked back out
    const part = 1 + T.part * bump(p, 0.0, 0.5);
    if (i <= 3) return transform(st.morph(win(p, T.waves)), { origin: C, scale: breathe * part });
    if (i <= 5) return transform(st.morph(win(p, T.frame)), { origin: C, scale: 1 - 0.5 * (1 - breathe) });
    const [w0, over] = i === 6 ? [T.burst, T.burstOver] : [T.pop, T.popOver];
    if (p < w0[0]) {
      const g = win(p, T.sink);
      return transform(a, { origin: st.ca, scale: Math.max(0.015, 1 - g), rotate: (i === 6 ? 1 : -1) * T.spin * g, dx: (C[0] - st.ca[0]) * g, dy: (C[1] - st.ca[1]) * g });
    }
    const g = win(p, w0);
    return transform(b, { origin: i === 7 ? st.cb : C, scale: Math.max(0.015, g + over * Math.sin(Math.PI * g)) });
  };
}

export const make = (look = LOOK) => ({
  pieces: () => build({}, look),
  poses: () => [
    { label: "rest", pieces: build(POSES.rest, look) },
    { label: "inhale", pieces: build(POSES.inhale, look) },
    { label: "KICK", pieces: build(POSES.kick, look) },
    { label: "rebound", pieces: build(POSES.rebound, look) },
  ],
  transit: makeTransit(),
});
export default make();
