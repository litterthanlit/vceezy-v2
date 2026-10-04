// "Front plate, unboxed" — BASS as a round driver whose basket is four of the
// logo's own crescents, bolted at the diagonals where the old plate's corner
// screws were. No box: the screws alone imply the plate.
//
//   L0  left crescent  + top-left screw      ┐ four basket crescents, each
//   R0  right crescent + bottom-right screw  │ carrying the screw at its
//   L2  top crescent   + top-right screw     │ clockwise tip through a
//   R2  bottom crescent+ bottom-left screw   ┘ zero-width slit (pinwheel)
//   L1  thin wave, hidden inside the left crescent at rest (fires on kicks)
//   R1  thin wave, hidden inside the right crescent
//   L3  surround: one fat brush loop (an ensō), open at the lit upper-left
//   R3  dust cap
//
// Slit exactness: each composite outline starts at its crescent tip J1 and
// runs J1 → E (slit) → screw loop → E → J1 → crescent. The slit, screw and
// crescent lengths are solved to exact multiples of the 128-point resample
// spacing, so every junction that touches white is sampled exactly and the
// slit stays zero-width after the engine resamples. Hold poses only use
// motions that preserve every segment length (rigid crescent + screw swing
// about the tip), so they stay exact too.
import { CX, CY, brush, transform, signedArea } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

const C = [CX, CY];
const D = Math.PI / 180;
const N = 128;
const polar = (r, deg, c = C) => [c[0] + r * Math.cos(deg * D), c[1] + r * Math.sin(deg * D)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lerp = (a, b, t) => a + (b - a) * t;
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const lenOf = (pts, closed = false) => {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (closed) s += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
  return s;
};
const rotAbout = (q, c, deg) => {
  const a = deg * D;
  const x = q[0] - c[0];
  const y = q[1] - c[1];
  return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
};

/** Swell with pointed tips; power < 1 = fuller belly. */
const swellAt = (max, power = 0.6) => (s) => max * Math.sin(Math.PI * clamp01(s)) ** power;
/** Ring weight at angle `deg`: w0 facing `light`, w1 opposite. */
const ringW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;
/** Brush stroke along a circle (radius R about c) from a0 to a1, width w(s, angle). */
function arcStroke(R, a0, a1, w, { n = 240, align = "centre", c = C } = {}) {
  const out = [];
  const inn = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const a = a0 + (a1 - a0) * s;
    const ww = w(s, a);
    const ro = align === "outer" ? R : R + ww / 2;
    out.push(polar(ro, a, c));
    inn.push(polar(ro - ww, a, c));
  }
  return [...out, ...inn.reverse()];
}

export const DEFAULTS = {
  Rb: 232, // basket crescent centreline radius
  wb: 38, // crescent belly weight
  bPow: 0.5,
  gap: 11.5, // degrees from each screw centre to the neighbouring crescent tips (both sides, solved ≈)
  lugr: 24, // screw radius (solved ≈)
  sR: 182, // surround outer radius
  sW: [24, 72], // surround weight [lit, shadow]
  light: 225,
  sGap: 9, // half-angle of the open highlight at the lit side
  sTip: 0.1,
  capR: 66,
  waveSpan: 19, // hidden wave half-span (deg)
  waveW: 24,
};

// ---- basket composite: crescent + screw (exactly sampled slit) ------------------

const circleLen = (r, m) => 2 * m * r * Math.sin(Math.PI / m);
const M_SCREW = 240;

function crescentLoop(o, a0, a1) {
  // loop starting at the clockwise tip (a1): inner edge back to a0, outer edge forward to a1
  const n = 240;
  const s = arcStroke(o.Rb, a0, a1, swellAt(o.wb, o.bPow), { n });
  const outer = s.slice(0, n + 1);
  const innerRev = s.slice(n + 1); // a1 → a0
  return [outer[n], ...innerRev.slice(1), ...outer.slice(1, n)];
}

const bisect = (f, lo, hi, it = 80) => {
  // f increasing; returns x with f(x) = 0
  for (let k = 0; k < it; k++) {
    const m = (lo + hi) / 2;
    if (f(m) < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
};

/** Solve slit / screw / crescent lengths to exact multiples of one spacing (mid = 180 frame). */
export function solveBasket(o) {
  const mid = 180;
  const as = mid + 45; // screw at the clockwise end
  const S = polar(o.Rb, as);
  const slitLen = (g1, rs) => Math.hypot(...[0, 1].map((k) => polar(o.Rb, as - g1)[k] - S[k])) - rs;
  const crescLen = (g0, g1) => lenOf(crescentLoop(o, mid - 45 + g0, mid + 45 - g1), true);
  const rs0 = o.lugr;
  const L0 = 2 * slitLen(o.gap, rs0) + circleLen(rs0, M_SCREW) + crescLen(o.gap, o.gap);
  const sp0 = L0 / N;
  let best = null;
  for (let a = 2; a <= 10; a++) {
    for (let b = Math.round(circleLen(rs0, M_SCREW) / sp0) - 5; b <= Math.round(circleLen(rs0, M_SCREW) / sp0) + 5; b++) {
      const c = N - 2 * a - b;
      for (let sp = sp0 * 0.85; sp <= sp0 * 1.15; sp += sp0 * 0.0025) {
        const rs = (b * sp) / (2 * M_SCREW * Math.sin(Math.PI / M_SCREW));
        // slit length grows with g1
        if (slitLen(30, rs) < a * sp || slitLen(0.5, rs) > a * sp) continue;
        const g1 = bisect((g) => slitLen(g, rs) - a * sp, 0.5, 30);
        // crescent length shrinks with g0 (shorter span)
        if (crescLen(0.5, g1) < c * sp || crescLen(40, g1) > c * sp) continue;
        const g0 = bisect((g) => c * sp - crescLen(g, g1), 0.5, 40);
        const score = (g0 - g1) ** 2 * 4 + ((rs - o.lugr) / 2) ** 2 + ((g0 + g1) / 2 - o.gap) ** 2 * 2;
        if (!best || score < best.score) best = { a, b, c, sp, rs, g0, g1, score };
      }
    }
  }
  return best;
}

/**
 * One composite piece in the mid = 180 frame, then rotated to `mid`. Pose
 * k: { push, twist, rattle } — radial shove, rotation about C, and the screw's
 * swing about the crescent tip (all length-preserving).
 */
function basketPiece(o, sol, mid, k = {}) {
  const { g0, g1, rs } = sol;
  const a0 = 180 - 45 + g0;
  const a1 = 180 + 45 - g1;
  const K = crescentLoop(o, a0, a1);
  const J1 = K[0];
  const S0 = polar(o.Rb, 225);
  const u = [J1[0] - S0[0], J1[1] - S0[1]];
  const ul = Math.hypot(...u);
  const thE = Math.atan2(u[1], u[0]) / D;
  const dir = Math.sign(signedArea(K)) === Math.sign(signedArea([polar(1, 0), polar(1, 120), polar(1, 240)])) ? 1 : -1;
  let screw = Array.from({ length: M_SCREW + 1 }, (_, j) => polar(rs, thE + (dir * 360 * j) / M_SCREW, S0));
  // rattle: the screw swings about the crescent tip (slit length unchanged)
  if (k.rattle) screw = screw.map((q) => rotAbout(q, J1, k.rattle));
  let pts = [J1, ...screw, J1, ...K.slice(1)];
  // rigid: rotate the whole piece from the 180 frame to `mid`, twist, push out radially
  const rot = mid - 180 + (k.twist ?? 0);
  pts = pts.map((q) => rotAbout(q, C, rot));
  const push = k.push ?? 0;
  const pd = [Math.cos((mid + (k.twist ?? 0)) * D) * push, Math.sin((mid + (k.twist ?? 0)) * D) * push];
  pts = pts.map(([x, y]) => [x + pd[0], y + pd[1]]);
  const tf = (q) => {
    const r = rotAbout(q, C, rot);
    return [r[0] + pd[0], r[1] + pd[1]];
  };
  const Sk = tf(k.rattle ? rotAbout(S0, J1, k.rattle) : S0);
  return { pts, J1: tf(J1), S: Sk, rs, ul };
}

// ---- surround, cap, waves ----------------------------------------------------------

const tipTaper = (s, t, p = 0.65) => Math.min(1, s / t, (1 - s) / t) ** p;

function surround(o, k = {}) {
  const cone = k.cone ?? 1;
  const R = o.sR * cone;
  const light = o.light + (k.swing ?? 0);
  const W = [o.sW[0] * (k.thin ?? 1) * cone, o.sW[1] * (k.deep ?? 1) * cone];
  const g = o.sGap * (k.gap ?? 1);
  return arcStroke(R, light + g, light + 360 - g, (s, a) => ringW(a, light, W) * tipTaper(s, o.sTip), { n: 360, align: "outer" });
}

const cap = (o, k = {}) => Array.from({ length: 200 }, (_, i) => polar(o.capR * (k.cap ?? 1), (360 * i) / 200));

/**
 * Thin side wave. phase 0 = hidden inside its side crescent; it rides out,
 * opens and thins to nothing by phase 1.
 */
export function waveShape(o, side, phase = 0, push = 0) {
  const mid = side < 0 ? 180 : 0;
  const ph = clamp01(phase);
  const R = o.Rb + push + 175 * ph ** 0.75;
  const hs = o.waveSpan + 16 * Math.sin((Math.PI / 2) * Math.min(1, ph * 1.6));
  const w = ph < 0.25 ? lerp(o.waveW, 20, ph / 0.25) : 20 * (1 - smooth((ph - 0.25) / 0.75)) + 0.6;
  return arcStroke(R, mid - hs, mid + hs, swellAt(w, 0.6), { n: 160 });
}

// ---- build -----------------------------------------------------------------------------

const MIDS = { 0: 180, 1: 0, 4: 270, 5: 90 }; // logo piece → crescent mid angle
const RATTLE = { 0: 1, 1: -0.8, 4: -1, 5: 0.9 }; // per-screw rattle sign/amount (loose bolts disagree)

export function build(opts = {}, k = {}) {
  const o = { ...DEFAULTS, ...opts };
  const sol = o.sol ?? solveBasket(o);
  const p = new Array(8);
  for (const i of [0, 1, 4, 5]) {
    const ki = { push: k.push ?? 0, twist: (k.twist ?? 0) * (i % 2 ? -1 : 1), rattle: (k.rattle ?? 0) * RATTLE[i] };
    const bp = basketPiece(o, sol, MIDS[i], ki);
    p[i] = { outline: bp.pts, origin: C, meta: { role: "basket", mid: MIDS[i], J1: bp.J1, S: bp.S, rs: bp.rs, counts: sol } };
  }
  p[2] = { outline: waveShape(o, -1, k.wave ?? 0, k.push ?? 0), origin: C, meta: { role: "wave", side: -1 } };
  p[3] = { outline: waveShape(o, 1, k.wave ?? 0, k.push ?? 0), origin: C, meta: { role: "wave", side: 1 } };
  p[6] = { outline: surround(o, k), origin: C, meta: { role: "surround" } };
  p[7] = { outline: cap(o, k), origin: C, meta: { role: "cap" } };
  return p;
}

export const POSES = [
  ["rest", {}],
  ["suck in", { cone: 0.9, deep: 1.28, thin: 1.15, cap: 0.64, push: -10, gap: 0.55, rattle: -4 }],
  ["KICK", { cone: 1.12, deep: 0.6, thin: 0.62, cap: 1.5, swing: -16, push: 22, rattle: 10, twist: 2.5, gap: 1.9, wave: 0.42 }],
  ["rebound", { cone: 0.97, deep: 1.1, cap: 0.84, swing: 9, push: -5, rattle: -7, twist: -1.5, wave: 0.85 }],
];

export const make = (opts = {}) => {
  const o = { ...DEFAULTS, ...opts };
  o.sol = solveBasket(o);
  return {
    pieces: () => build(o),
    poses: () => POSES.map(([label, k]) => ({ label, pieces: build(o, k) })),
    opts: o,
  };
};

export default make();
