/**
 * BASS — "Speaker flanked by the logo's waves"  ((◉))
 *
 * A front-on round driver flanked by the logo's own crescents as its sound
 * waves. Hybrid of the round-1 finalists:
 *   - from "Subwoofer in 3/4": the logo's arcs stay arcs and become the air
 *     the speaker fires (and the clean, mostly in-place transit);
 *   - from "Driver, evolved": real driver hardware so it never reads as a
 *     bullseye: a basket with four screw lugs, a fat lit surround, a dust cap
 *     (but round, no box, so nothing echoes the cassette shell);
 *   - from "Brush bass clef": brush crescents with swelled bellies and
 *     pointed tips, read in one glance.
 *
 * Pieces, logo order [L0, R0, L1, R1, L2, R2, L3, R3]:
 *   L0 R0  outer waves   brush crescents; own curvature, not concentric with
 *   L1 R1  inner waves   the driver, so they read as the logo's (((( ))))
 *   L2 R2  basket        two halves of a thin machined ring, each carrying two
 *                        screw lugs at the diagonals; the halves overlap
 *                        seamlessly at top and bottom (taper hidden under the
 *                        partner half)
 *   L3     surround      one self-overlapping brush loop: outer edge a true
 *                        circle, weight follows the light (14 lit upper-left
 *                        → 66 in shadow lower-right), so the roll reads as a
 *                        3D rubber roll, not a concentric band
 *   R3     dust cap      solid disc, sitting in the centre of the (eccentric)
 *                        cone opening
 * A 14-unit hairline of air separates basket and surround.
 *
 * HOLD (aggressive, parametric — never tween pose outlines):
 *   state = { push, scale, phi, airW, swing }
 *     push   cone excursion: + punches the cap out (1.5×) and stretches the
 *            roll thin; − sucks the cap in and fattens the roll
 *     scale  whole-driver jolt (basket included) on the hit
 *     phi    shockwave conveyor phase, +0.5 per beat, only ever increases:
 *            wave age = frac(restAge + phi). A wave is born just outside the
 *            basket (width 0, short enough to clear the lugs), swells into the inner slot, flies to the
 *            outer slot, then is flung out and thins to nothing; at age 1 it
 *            has zero width and re-enters at age 0, so the loop is seamless.
 *            The two waves per side swap slots every beat (L0 is the outer
 *            wave on even beats, the inner one on odd beats) — stop the hold
 *            on an even beat, or morph back from whatever is on screen.
 *     airW   wave weight multiplier (fat blast on the hit)
 *     swing  light direction offset (the roll's shadow swings on the hit)
 *   build(state) gives the exact geometry; live(state, meta, x, y) maps a REST
 *   point to its live position (what a runtime point() hook would do); the
 *   pose keyframes below are produced by live(), from the engine-resampled
 *   rest outlines, to prove the loop is plain parameter changes.
 *
 * TRANSIT: the logo's waves part a touch, glide onto the driver's flanks with
 *   a polar sweep (arcs swing, never cut chords), get sucked in as the speaker
 *   inhales, then are kicked back out; the middle crescents bend into the
 *   basket halves and sprout their lugs; the innermost pair shrinks into the
 *   centre as a tiny "( )"... and the driver BURSTS out of that point: the
 *   surround blasts outward, the dust cap punches last with overshoot.
 */
import { CX, CY, transform, resampleClosed, align, flattenPath, logoPaths } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

const C = [CX, CY];
const D = Math.PI / 180;
const polar = (r, deg, c = C) => [c[0] + r * Math.cos(deg * D), c[1] + r * Math.sin(deg * D)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lerp = (a, b, t) => a + (b - a) * t;
const frac = (x) => x - Math.floor(x);
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const smax = (a, b, k) => (a + b + Math.sqrt((a - b) ** 2 + k * k)) / 2;

// ---- look -------------------------------------------------------------------
export const LOOK = {
  frame: { Rm: 206, w: 20, over: 12, taper: 6, lugAt: [45, 135, 225, 315], lugR: 210, lugRho: 32, fillet: 34 },
  sur: { R: 182, w: [14, 66], light: 225, ov: 16 },
  capR: 74,
  capShift: 0.5, // fraction of the roll's eccentricity the cap follows toward the light (centres it in the cone)
  wavePow: 0.75, // crescent belly profile sin(pi s)^pow
  // shockwave conveyor: values at ages 0 (born at the basket), 0.25 (inner rest), 0.75 (outer rest), 0.9, 1 (gone)
  track: {
    age: [0, 0.25, 0.75, 0.9, 1],
    X: [250, 290, 362, 410, 450], // apex distance from the driver centre (born just clear of the lugs)
    rho: [240, 210, 252, 280, 300], // own radius of curvature (born nearly concentric with the basket)
    a: [34, 50, 47, 42, 36], // half-span on its own circle (deg): born short, so its tips clear the lugs
    T: [0, 48, 54, 46, 0], // belly weight
  },
  rest: [0.25, 0.75], // inner, outer
};

// ---- geometry -----------------------------------------------------------------
/** Weight at angle deg: w0 facing `light`, w1 opposite (cosine blend). */
const ringW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;
const prof = (s, pow) => Math.sin(Math.PI * clamp01(s)) ** pow;

/**
 * Brush crescent facing `side` (0 right, 180 left): apex at distance X from
 * the driver centre, outer edge a circle of radius rho spanning ±a, inner
 * edge T·sin(πs)^pow inside it (swelled belly, pointed tips).
 */
function crescent(X, rho, a, T, side, pow, steps = 90) {
  const k = polar(X - rho, side);
  T = Math.max(T, 0.2);
  const pts = [];
  for (let i = 0; i <= steps; i++) pts.push(polar(rho, side - a + (2 * a * i) / steps, k));
  for (let i = steps - 1; i >= 1; i--) {
    const s = i / steps;
    pts.push(polar(rho - T * prof(s, pow), side - a + 2 * a * s, k));
  }
  return pts;
}

/** Far intersection of the ray at angle th (from C) with a lug disc; 0 if missed. */
function lugReach(th, Rl, tl, rho) {
  const dl = (th - tl) * D;
  const s = Rl * Math.sin(dl);
  if (Math.abs(s) >= rho) return 0;
  return Rl * Math.cos(dl) + Math.sqrt(rho * rho - s * s);
}

/** Basket half (side -1 left, 1 right): runs `over`° past each pole, its last `taper`° tapering to a point hidden under the other half. Lugs filleted on. */
function basketHalf(side, f, steps = 220) {
  const a0 = side < 0 ? 270 + f.over : -90 - f.over;
  const a1 = side < 0 ? 90 - f.over : 90 + f.over;
  const span = Math.abs(a1 - a0);
  const out = [];
  const inn = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const d = Math.min(i, steps - i) * (span / steps);
    const wl = f.w * Math.min(1, d / f.taper) ** 0.5; // full weight until `over - taper`° past the pole: both halves are solid across the joint
    let ro = f.Rm + wl / 2;
    for (const tl of f.lugAt) {
      const reach = lugReach(a, f.lugR, tl, f.lugRho);
      if (reach > 0) ro = smax(ro, reach, f.fillet);
    }
    out.push(polar(ro, a));
    inn.push(polar(f.Rm - wl / 2, a));
  }
  return [...out, ...inn.reverse()];
}

/** Full ring as one self-overlapping brush loop (blunt ends overlapped `ov`° at the lit side; first pass inset a hair so no edge is shared). */
const INSET = 2.2;
const seamInset = (da, ov) => (da >= ov ? 0 : 1 - smooth((da - 0.1 * ov) / (0.8 * ov)));
function loopRing(R, Wf, start, ov, steps = 360) {
  const a0 = start - ov / 2;
  const out = [];
  const inn = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((360 + ov) * i) / steps;
    const ins = INSET * seamInset(a - a0, ov);
    out.push(polar(R - ins, a));
    inn.push(polar(R - Wf(a) + ins, a));
  }
  return [...out, ...inn.reverse()];
}

const disc = (r, c, n = 160) => Array.from({ length: n }, (_, i) => polar(r, (360 * i) / n, c));

/** Conveyor lookup. R-like keys: cubic Hermite (keeps moving through the rest ages); T: swells fast after birth, thins away at the end. */
function track(key, age, o = LOOK) {
  const A = o.track.age;
  const V = o.track[key];
  const x = clamp01(age);
  let i = 0;
  while (i < A.length - 2 && x > A[i + 1]) i++;
  const u = (x - A[i]) / (A[i + 1] - A[i]);
  if (key === "T") {
    if (i === 0) return lerp(V[0], V[1], Math.sin((Math.PI / 2) * u));
    if (i === A.length - 2) return lerp(V[i], V[i + 1], u * u);
    return lerp(V[i], V[i + 1], smooth(u));
  }
  const m = (j) => (V[Math.min(A.length - 1, j + 1)] - V[Math.max(0, j - 1)]) / (A[Math.min(A.length - 1, j + 1)] - A[Math.max(0, j - 1)]);
  const h = A[i + 1] - A[i];
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * V[i] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * V[i + 1] + (u3 - u2) * h * m(i + 1);
}
const waveParams = (age, airW = 1, o = LOOK) => ({ X: track("X", age, o), rho: track("rho", age, o), a: track("a", age, o), T: track("T", age, o) * airW });

/** Derived per-state driver numbers (shared by build and live). */
function driver(state = {}, o = LOOK) {
  const { push = 0, scale = 1, swing = 0 } = state;
  const kick = Math.max(push, 0);
  const suck = Math.max(-push, 0);
  const deep = 1 - 0.45 * kick + 0.35 * suck;
  const light = o.sur.light + swing;
  const sw = [o.sur.w[0] * Math.sqrt(deep), o.sur.w[1] * deep];
  const capC = polar(((sw[1] - sw[0]) / 2) * o.capShift * scale, light);
  const capR = o.capR * scale * (1 + 0.42 * kick - 0.3 * suck);
  return { scale, light, sw, capC, capR };
}

// ---- build ---------------------------------------------------------------------
export function build(state = {}, o = LOOK) {
  const { phi = 0, airW = 1 } = state;
  const dv = driver(state, o);
  const basket = (side) => transform(basketHalf(side, o.frame), { origin: C, scale: dv.scale });
  const sur = transform(loopRing(o.sur.R, (a) => ringW(a, dv.light, dv.sw), dv.light, o.sur.ov), { origin: C, scale: dv.scale });
  const ages = [frac(o.rest[0] + phi + 1e-9), frac(o.rest[1] + phi + 1e-9)];
  const wave = (slot, side) => {
    const w = waveParams(ages[slot], airW, o);
    return { outline: crescent(w.X, w.rho, w.a, w.T, side, o.wavePow), origin: C, meta: { role: "wave", slot, side, restAge: o.rest[slot] } };
  };
  return [
    wave(1, 180),
    wave(1, 0),
    wave(0, 180),
    wave(0, 0),
    { outline: basket(-1), origin: C, meta: { role: "basket", side: -1 } },
    { outline: basket(1), origin: C, meta: { role: "basket", side: 1 } },
    { outline: sur, origin: C, meta: { role: "surround" } },
    { outline: disc(dv.capR, dv.capC), origin: dv.capC, meta: { role: "cap" } },
  ];
}

// ---- live: rest point -> live point (what the runtime's point() hook does) --------
export function live(state, meta, x, y, o = LOOK) {
  const { phi = 0, airW = 1 } = state;
  const rest = driver({}, o);
  const now = driver(state, o);
  if (meta.role === "basket") return [CX + (x - CX) * now.scale, CY + (y - CY) * now.scale];
  if (meta.role === "cap") {
    const k = now.capR / rest.capR;
    return [now.capC[0] + (x - rest.capC[0]) * k, now.capC[1] + (y - rest.capC[1]) * k];
  }
  if (meta.role === "surround") {
    const th = Math.atan2(y - CY, x - CX) / D;
    const r = Math.hypot(x - CX, y - CY);
    const w0 = ringW(th, rest.light, rest.sw);
    const f = clamp01((o.sur.R - r) / w0); // 0 outer edge … 1 inner edge
    const w1 = ringW(th, now.light, now.sw);
    return polar((o.sur.R - f * w1) * now.scale, th);
  }
  // wave: crescent-local coordinates (s along, f across) are invariant; the crescent's parameters change with age
  const w0 = waveParams(meta.restAge, 1, o);
  const w1 = waveParams(frac(meta.restAge + phi + 1e-9), airW, o);
  const k0 = polar(w0.X - w0.rho, meta.side);
  const th = wrap180(Math.atan2(y - k0[1], x - k0[0]) / D - meta.side);
  const r = Math.hypot(x - k0[0], y - k0[1]);
  const s = clamp01((th + w0.a) / (2 * w0.a));
  const belly = w0.T * prof(s, o.wavePow);
  const f = belly > 1e-6 ? clamp01((w0.rho - r) / belly) : 0;
  const k1 = polar(w1.X - w1.rho, meta.side);
  return polar(w1.rho - f * Math.max(w1.T, 0.2) * prof(s, o.wavePow), meta.side - w1.a + 2 * w1.a * s, k1);
}

// ---- hold --------------------------------------------------------------------------
export const POSES = {
  rest: {},
  // anticipation: cone sucked deep (cap 0.76×, roll fattens), driver draws in
  inhale: { push: -0.8, scale: 0.955, phi: 0.04 },
  // the hit: cap punches out 1.5×, roll stretches thin, driver jolts 1.07×, shadow swings, waves blasted out fat — the outer pair flung off
  kick: { push: 1.15, scale: 1.07, phi: 0.2, airW: 1.35, swing: -14 },
  // follow-through: cone rings back past rest, a new wave peels off the basket while the fat one keeps flying
  rebound: { push: -0.2, scale: 0.99, phi: 0.36, airW: 0.95, swing: 6 },
};
const KEYS = [
  [0, POSES.rest],
  [0.16, POSES.inhale],
  [0.26, POSES.kick],
  [0.46, POSES.rebound],
  [1, { phi: 0.5 }],
];
/** Preview beat timeline: t in beats; phi advances 0.5 per beat. */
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

// engine-like resample (as the build step does), used to drive live() from the real rest outlines
const LOGO = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const REST = build();
const REST_PTS = REST.map((p, i) => align(LOGO[i], resampleClosed(p.outline)));
/** Pieces for a state, produced by mapping the rest outlines through live() (runtime-faithful). */
export function pieces(state = {}) {
  return REST.map((p, i) => ({ outline: REST_PTS[i].map(([x, y]) => live(state, p.meta, x, y)), origin: p.origin, meta: p.meta }));
}

// ---- transit -------------------------------------------------------------------------
function correspond(a, b) {
  const n = a.length;
  let best = Infinity;
  let res = b;
  for (const cand of [b, [...b].reverse()]) {
    for (let s = 0; s < n; s++) {
      let sum = 0;
      for (let k = 0; k < n && sum < best; k++) {
        const q = cand[(k + s) % n];
        sum += (q[0] - a[k][0]) ** 2 + (q[1] - a[k][1]) ** 2;
      }
      if (sum < best) {
        best = sum;
        res = cand.map((_, k) => cand[(k + s) % n]);
      }
    }
  }
  return res;
}
function polarOf(pts) {
  let prev = null;
  return pts.map(([x, y]) => {
    let t = Math.atan2(y - CY, x - CX) / D;
    if (prev !== null) t = prev + wrap180(t - prev);
    prev = t;
    return [Math.hypot(x - CX, y - CY), t];
  });
}
/** Polar morph a -> b (same indexing): radii and unwrapped angles interpolate, so arcs sweep instead of cutting chords. */
function polarMorph(a, b) {
  const pa = polarOf(a);
  const pb = polarOf(b);
  const mid = a.length >> 1;
  const off = Math.round((pb[mid][1] - pa[mid][1] - wrap180(pb[mid][1] - pa[mid][1])) / 360) * 360;
  return (g) => pa.map(([ra, ta], k) => polar(ra + (pb[k][0] - ra) * g, ta + (pb[k][1] - off - ta) * g));
}
const centroid = (pts) => pts.reduce((s, q) => [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length], [0, 0]);
const win = (p, [a, b]) => smooth((p - a) / (b - a));
const bump = (p, a, b) => (p <= a || p >= b ? 0 : Math.sin((Math.PI * (p - a)) / (b - a)) ** 2);

export const TIMING = {
  waves: [0.0, 0.66],
  basket: [0.0, 0.66],
  sink: [0.0, 0.36], // innermost pair shrinks into the centre
  burst: [0.38, 0.9], // surround blasts out of it
  pop: [0.5, 1.0], // dust cap punches last
  burstOver: 0.12,
  popOver: 0.32,
  part: 0.08, // waves part outward while the basket forms
  inhale: 0.06, // ...then get sucked in around the burst
};
export function makeTransit(T = TIMING) {
  const cache = new Map();
  return (pIn, a, b, i) => {
    const p = clamp01(pIn);
    if (p >= 1) return b;
    if (!cache.has(i)) cache.set(i, i <= 5 ? { morph: polarMorph(a, correspond(a, b)) } : { ca: centroid(a), cb: centroid(b) });
    const st = cache.get(i);
    const breathe = 1 - T.inhale * bump(p, 0.28, 0.7) + 0.04 * bump(p, 0.68, 1);
    if (i <= 3) return transform(st.morph(win(p, T.waves)), { origin: C, scale: breathe * (1 + T.part * bump(p, 0, 0.5)) });
    if (i <= 5) return transform(st.morph(win(p, T.basket)), { origin: C, scale: 1 - 0.5 * (1 - breathe) });
    const [w0, over] = i === 6 ? [T.burst, T.burstOver] : [T.pop, T.popOver];
    if (p < w0[0]) {
      const g = win(p, T.sink);
      return transform(a, { origin: st.ca, scale: Math.max(0.015, 1 - g), dx: (C[0] - st.ca[0]) * g, dy: (C[1] - st.ca[1]) * g });
    }
    const g = win(p, w0);
    return transform(b, { origin: i === 7 ? st.cb : C, scale: Math.max(0.015, g + over * Math.sin(Math.PI * g)) });
  };
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: pieces(POSES.rest) },
    { label: "inhale", pieces: pieces(POSES.inhale) },
    { label: "KICK", pieces: pieces(POSES.kick) },
    { label: "rebound", pieces: pieces(POSES.rebound) },
  ],
  transit: makeTransit(),
};
