// "Front plate, unboxed" — BASS as a round driver whose basket is four of the
// logo's own crescents, bolted at the diagonals where the old plate's corner
// screws were. No box: the screws alone imply the plate.
//
//   L0  top crescent    + top-right screw     ┐ four basket crescents, each
//   R0  bottom crescent + bottom-left screw   │ carrying the screw at its
//   L1  left crescent   + top-left screw      │ clockwise tip through a
//   R1  right crescent  + bottom-right screw  ┘ zero-width slit (pinwheel)
//   L2  thin wave, hidden inside the left crescent at rest (fires on kicks)
//   R2  thin wave, hidden inside the right crescent
//   L3  dust cap
//   R3  surround: one fat brush loop (an ensō), open at the lit upper-left
//
// Slit exactness: each composite outline starts at its crescent tip J1 and
// runs J1 → E (slit) → screw loop → E → J1 → crescent. The slit, screw and
// crescent lengths are solved to exact multiples of the 128-point resample
// spacing, so every junction that touches white is sampled exactly and the
// slit stays zero-width after the engine resamples. Hold poses only use
// motions that preserve every segment length (rigid crescent + screw swing
// about the tip), so they stay exact too.
import { CX, CY, brush, transform, signedArea, resampleClosed } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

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
/**
 * Crescent profile: S(1+β)/(1+βS) with S = sin(πs). Smooth everywhere, tips
 * close linearly (sharp wedges that survive resampling, like the logo's
 * lunes) while the belly stays full (β = 2 ≈ sin^0.5 at the quarter points).
 */
const luneAt = (max, beta = 2.2) => (s) => {
  const S = Math.sin(Math.PI * clamp01(s));
  return (max * S * (1 + beta)) / (1 + beta * S);
};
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
  wb: 42, // crescent belly weight
  bBeta: 1.4, // crescent belly fullness (0 = plain sine sliver)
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

function crescentLoop(o, a0, a1, wb = o.wb) {
  // loop starting at the clockwise tip (a1): inner edge back to a0, outer edge forward to a1
  const n = 240;
  const s = arcStroke(o.Rb, a0, a1, luneAt(wb, o.bBeta), { n });
  const outer = s.slice(0, n + 1);
  const innerRev = s.slice(n + 1); // a1 → a0
  return [outer[n], ...innerRev.slice(1), ...outer.slice(1, n)];
}

const bisect = (f, lo, hi, it = 60) => {
  // f increasing; returns x with f(x) = 0
  for (let k = 0; k < it; k++) {
    const m = (lo + hi) / 2;
    if (f(m) < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
};

/**
 * Solve slit / screw / crescent lengths to exact multiples of one spacing
 * (mid = 180 frame): J1, E (twice) and the crescent's free tip all land on
 * resample positions. Memoised per geometry.
 */
const SOLVED = new Map();
export function solveBasket(o) {
  const key = JSON.stringify([o.Rb, o.wb, o.bBeta, o.gap, o.lugr]);
  if (SOLVED.has(key)) return SOLVED.get(key);
  const mid = 180;
  const as = mid + 45; // screw at the clockwise end
  const S = polar(o.Rb, as);
  const slitLen = (g1, rs) => Math.hypot(...[0, 1].map((k) => polar(o.Rb, as - g1)[k] - S[k])) - rs;
  const loop = (g0, g1, wb = o.wb) => crescentLoop(o, mid - 45 + g0, mid + 45 - g1, wb);
  const crescLen = (g0, g1, wb) => lenOf(loop(g0, g1, wb), true);
  const innerLen = (g0, g1, wb) => lenOf(loop(g0, g1, wb).slice(0, 241)); // J1 → free tip along the inner edge
  const rs0 = o.lugr;
  const L0 = 2 * slitLen(o.gap, rs0) + circleLen(rs0, M_SCREW) + crescLen(o.gap, o.gap);
  const sp0 = L0 / N;
  const cands = [];
  for (let a = 3; a <= 7; a++) {
    const bMid = Math.round(circleLen(rs0, M_SCREW) / sp0);
    for (let b = bMid - 4; b <= bMid + 4; b++) {
      const c = N - 2 * a - b;
      for (let sp = sp0 * 0.86; sp <= sp0 * 1.14; sp += sp0 * 0.005) {
        const rs = (b * sp) / (2 * M_SCREW * Math.sin(Math.PI / M_SCREW));
        if (slitLen(30, rs) < a * sp || slitLen(0.5, rs) > a * sp) continue;
        const g1 = bisect((g) => slitLen(g, rs) - a * sp, 0.5, 30, 40);
        if (crescLen(0.5, g1) < c * sp || crescLen(40, g1) > c * sp) continue;
        const g0 = bisect((g) => c * sp - crescLen(g, g1), 0.5, 40, 40);
        const score = (g0 - g1) ** 2 * 4 + ((rs - o.lugr) / 2) ** 2 + ((g0 + g1) / 2 - o.gap) ** 2 * 2;
        cands.push({ a, b, c, sp, rs, g0, g1, score });
      }
    }
  }
  cands.sort((x, y) => x.score - y.score);
  // Refine the best few: nudge the belly weight (re-solving g0 to keep the
  // total) until the free tip is a whole number of samples from J1; keep the
  // candidate that needs the smallest nudge.
  let best = null;
  for (const cd of cands.slice(0, 24)) {
    const { sp, c, g1 } = cd;
    const g0For = (wb) => bisect((g) => c * sp - crescLen(g, g1, wb), 0.5, 40, 50);
    const c1 = Math.round(innerLen(cd.g0, g1, o.wb) / sp);
    const lo = o.wb * 0.8;
    const hi = o.wb * 1.25;
    const f = (w) => c1 * sp - innerLen(g0For(w), g1, w); // inner edge shortens as the belly grows
    if (f(lo) > 0 || f(hi) < 0) continue;
    const wb = bisect(f, lo, hi, 50);
    const g0 = g0For(wb);
    const total = cd.score + (g0 - g1) ** 2 * 4 + ((wb - o.wb) / 1.5) ** 2;
    if (!best || total < best.total) best = { ...cd, wb, g0, c1, total };
  }
  SOLVED.set(key, best);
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
  const K = crescentLoop(o, a0, a1, sol.wb ?? o.wb);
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

function surroundRaw(o, k, lam = 1) {
  const cone = k.cone ?? 1;
  const R = o.sR * cone;
  const light = o.light + (k.swing ?? 0);
  const W = [o.sW[0] * (k.thin ?? 1) * cone * lam, o.sW[1] * (k.deep ?? 1) * cone * lam];
  const g = o.sGap * (k.gap ?? 1);
  return arcStroke(R, light + g, light + 360 - g, (s, a) => ringW(a, light, W) * tipTaper(s, o.sTip), { n: 360, align: "outer" });
}

/**
 * The ensō, with its weight nudged (≤ a few %) so its far tip lands exactly on
 * a resample position (its near tip is the outline's first point), so both
 * tips stay pointed after the engine resamples it.
 */
function surround(o, k = {}) {
  const n = 360;
  const outerLen = (pts) => lenOf(pts.slice(0, n + 1));
  const ratio = (lam) => {
    const pts = surroundRaw(o, k, lam);
    return outerLen(pts) / lenOf(pts, true);
  };
  const m = Math.round(N * ratio(1));
  const lam = bisect((l) => ratio(l) - m / N, 0.85, 1.15); // ratio grows with weight (inner edge shrinks)
  return surroundRaw(o, k, lam);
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
  const w = ph < 0.2 ? lerp(o.waveW, 22, ph / 0.2) : ph < 0.8 ? lerp(22, 11, (ph - 0.2) / 0.6) : lerp(11, 0.6, (ph - 0.8) / 0.2);
  return arcStroke(R, mid - hs, mid + hs, swellAt(w, 0.6), { n: 160 });
}

// ---- build -----------------------------------------------------------------------------

const MIDS = { 0: 270, 1: 90, 2: 180, 3: 0 }; // logo piece → crescent mid angle
const BASKET = [0, 1, 2, 3];
const TURN = { 0: 90, 1: 90, 2: 0, 3: 0 }; // quarter-turn orbit in the transit
const RATTLE = { 0: -1, 1: 0.9, 2: 1, 3: -0.8 }; // per-screw rattle sign/amount (loose bolts disagree)

export function build(opts = {}, k = {}) {
  const o = { ...DEFAULTS, ...opts };
  const sol = o.sol ?? solveBasket(o);
  const p = new Array(8);
  for (const i of BASKET) {
    const ki = { push: k.push ?? 0, twist: (k.twist ?? 0) * (i % 2 ? -1 : 1), rattle: (k.rattle ?? 0) * RATTLE[i] };
    const bp = basketPiece(o, sol, MIDS[i], ki);
    p[i] = { outline: bp.pts, origin: C, meta: { role: "basket", mid: MIDS[i], J1: bp.J1, S: bp.S, rs: bp.rs, counts: sol } };
  }
  p[4] = { outline: waveShape(o, -1, k.wave ?? 0, k.push ?? 0), origin: C, meta: { role: "wave", side: -1 } };
  p[5] = { outline: waveShape(o, 1, k.wave ?? 0, k.push ?? 0), origin: C, meta: { role: "wave", side: 1 } };
  p[6] = { outline: cap(o, k), origin: C, meta: { role: "cap" } };
  p[7] = { outline: surround(o, k), origin: C, meta: { role: "surround" } };
  return p;
}

export const POSES = [
  ["rest", {}],
  ["suck in", { cone: 0.88, deep: 1.3, thin: 1.2, cap: 0.6, push: -12, gap: 0.5, rattle: -5 }],
  ["KICK", { cone: 1.14, deep: 0.55, thin: 0.55, cap: 1.6, swing: -18, push: 30, rattle: 12, twist: 3, gap: 2.0, wave: 0.4 }],
  ["rebound", { cone: 0.95, deep: 1.12, thin: 1.05, cap: 0.82, swing: 10, push: -6, rattle: -8, twist: -2, wave: 0.78 }],
];


// ---- transit ---------------------------------------------------------------------------
//
// Nothing crosses the middle and nothing spins as a whole: every crescent
// sweeps round the centre (polar morph: radii and angles interpolate, so arcs
// orbit instead of cutting chords).
//   L0 / R0   the outer arcs swing a quarter turn clockwise (nothing lies
//             outside them to cross) and cap the top / bottom; the leading
//             tip swells into a droplet and pinches off as the screw.
//   L1 / R1   tighten into the side crescents, dripping their screws the same way.
//   L2 / R2   tuck into the side crescents (they come back out as the waves).
//   R3        wraps clockwise round the centre into the ensō.
//   L3        condenses into the dust cap, which punches out last (overshoot).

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

/** a, b index-matched; returns g -> outline. `turn` = intended net rotation (deg) of the piece's middle. */
function polarMorph(a, b, ref = a.length >> 1) {
  const pa = polarOf(a);
  const pb = polarOf(b);
  const off = Math.round((pb[ref][1] - pa[ref][1] - wrap180(pb[ref][1] - pa[ref][1])) / 360) * 360;
  return (g, gk = null) =>
    pa.map(([ra, ta], k) => {
      const t = gk ? gk(k, g) : g;
      return polar(ra + (pb[k][0] - ra) * t, ta + (pb[k][1] - off - ta) * t);
    });
}

const win = (p, [a, b]) => smooth((p - a) / (b - a));
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;

export const TIMING = {
  basket: { 0: [0.0, 0.74], 1: [0.0, 0.74], 2: [0.14, 0.86], 3: [0.14, 0.86] },
  orbitIn: 1.8, // L0 / R0 orbit lags their tightening
  wave: [0.12, 0.8],
  surround: [0.04, 0.84],
  cap: [0.22, 0.8],
  capPop: 0.22,
};

export function makeTransit(opts = {}) {
  const o = { ...DEFAULTS, ...opts };
  const T = { ...TIMING, ...(opts.timing ?? {}) };
  const sol = o.sol ?? solveBasket(o);
  const rest = build(o);
  const cache = new Map();
  const tipOf = (L, i) => {
    // the logo crescent's tip that becomes the screw: upper for L0 / L2, lower for R0 / R2
    let best = 0;
    for (let k = 1; k < L.length; k++) if (i === 0 || i === 2 ? L[k][1] < L[best][1] : L[k][1] > L[best][1]) best = k;
    return best;
  };
  const prep = (L, i) => {
    if (cache.has(i)) return cache.get(i);
    const Traw = resampleClosed(rest[i].outline); // canonical order (composites start at J1)
    let st;
    if (BASKET.includes(i)) {
      // L2 / R2 orbit a quarter turn clockwise; shape morphs in the co-rotating frame,
      // where every composite is just a side crescent with its screw at the leading tip
      const turn = TURN[i];
      const Tc = Traw.map((q) => rotAbout(q, C, -turn));
      const { a, b } = sol;
      let Ls = L;
      if (Math.sign(signedArea(L)) !== Math.sign(signedArea(Tc))) Ls = [...L].reverse();
      const tip = tipOf(Ls, i);
      const centre = a + Math.floor(b / 2); // the screw sample farthest from the crescent tip
      const n = Ls.length;
      const src = Tc.map((_, k) => Ls[(((tip + k - centre) % n) + n) % n]);
      st = { kind: "basket", src, Tc, turn };
    } else if (i === 4 || i === 5) {
      st = { kind: "wave", morph: polarMorph(L, correspond(L, Traw)) };
    } else if (i === 7) {
      st = { kind: "surround", morph: polarMorph(L, correspond(L, Traw)) };
    } else {
      st = { kind: "cap", B: correspond(L, Traw) };
    }
    cache.set(i, st);
    return st;
  };
  return (pIn, L, _target, i) => {
    const p = clamp01(pIn);
    const st = prep(L, i);
    if (st.kind === "basket") {
      const g = win(p, T.basket[i]);
      // the big outer arcs tighten first and orbit after (ease-in), so the swing stays inside the frame
      const go = st.turn ? g ** T.orbitIn : g;
      const phi = st.turn * go;
      return st.src.map((q, k) => rotAbout([lerp(q[0], st.Tc[k][0], g), lerp(q[1], st.Tc[k][1], g)], C, phi));
    }
    if (st.kind === "wave") return st.morph(win(p, T.wave));
    if (st.kind === "surround") return st.morph(win(p, T.surround));
    // cap: the inner arc condenses into the cap; the cone punches out last with an overshoot
    const g = win(p, T.cap);
    const pop = 1 + T.capPop * Math.sin(Math.PI * clamp01((p - 0.62) / 0.38)) * (p > 0.62 ? 1 : 0);
    return L.map(([x, y], k) => {
      const q = [x + (st.B[k][0] - x) * g, y + (st.B[k][1] - y) * g];
      return [CX + (q[0] - CX) * pop, CY + (q[1] - CY) * pop];
    });
  };
}

export const make = (opts = {}) => {
  const o = { ...DEFAULTS, ...opts };
  o.sol = solveBasket(o);
  return {
    pieces: () => build(o),
    poses: () => POSES.map(([label, k]) => ({ label, pieces: build(o, k) })),
    transit: makeTransit(o),
    opts: o,
  };
};

export default make();
