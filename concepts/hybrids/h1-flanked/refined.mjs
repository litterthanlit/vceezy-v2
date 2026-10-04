/**
 * BASS — "Speaker flanked by the logo's waves", refined.   (( ◉ ))
 *
 * The logo's four pairs of crescents each close in turn:
 *   L0 R0, L1 R1  stay crescents: the shockwaves the woofer fires. Deep, logo-like brush crescents
 *                 (own curvature, swelled belly, needle tips) that are fattest when fired and thin as
 *                 they fly (58 inner → 42 outer) — the opposite of the logo's (and a broadcast glyph's)
 *                 arcs, so it reads as air leaving a driver, not an echo of the mark.
 *   L2 R2         curl shut into the ROLL: one brush stroke round the cone (an ensō) that starts as a
 *                 needle on the lit upper-left, swells to a fat shadow belly lower-right, and comes back
 *                 round so its end needle slips inside the start needle. Weight follows the light
 *                 (14 → 66), so it reads as a lit rubber roll, never as an even concentric band.
 *   L3 R3         the innermost "( )" fuses into the DUST CAP (two overlapping half discs).
 * Two elements in the driver (roll + cap) instead of basket + roll + cap: no bullseye, no lugs to
 * facet, no box to echo the cassette, no vertical bars to echo the waveform. Joins (roll at the shadow
 * side, cap at the vertical) are hidden overlaps, seamless in every pose.
 *
 * HOLD — parametric, regenerated every frame, never tweened between pose outlines:
 *   state = { push, scale, phi, airW, swing }
 *     push   cone excursion: + punches the cap out (≤1.3×) and thins the roll (shadow ≥ 0.7 of rest);
 *            − sucks the cap in (0.8×) and fattens the roll
 *     scale  whole-driver jolt (0.955 … 1.07)
 *     phi    shockwave conveyor phase; only ever increases, +1 per beat (one wave launched per push).
 *            wave age = frac(restAge + phi): born at the roll (zero width, short), swells into the inner
 *            slot, flies to the outer slot, is flung out, thins and shortens away. Width is exactly 0 for
 *            ages ≥ 0.97 and ≤ 0.02, so the wrap is invisible (zero area). phi is an integer at every
 *            beat boundary → every beat ends exactly on the rest pose (L0/R0 always the outer wave there).
 *     airW   wave weight multiplier (fat blast on the hit)
 *     swing  light direction offset: the roll's shadow belly swings on the hit
 *   Beat: inhale (old wave gone, cone sucked in) → KICK at 0.24 (fires a fat wave) → rebound (waves in
 *   their slots) → push 2 at 0.6 (smaller, fires the next wave) → settle → rest.
 *   live(state, meta, x, y) maps an engine-resampled REST point to its live position (the runtime's
 *   point() hook; 128 points, nothing rebuilt). The pose keyframes are produced through it.
 *
 * TRANSIT (custom; p=0 is the logo exactly, p=1 the shape exactly):
 *   the innermost "( )" sinks into a mini "( )" at the centre and vanishes; the middle pair — starting
 *   as the logo's own half-ellipse crescents — round out, tilt and swing shut like a disc turning to
 *   face you, tips reaching past their mark before the ensō settles; the cap blooms out of the centre
 *   through the closing roll and punches past full size; the outer crescents part, glide onto the
 *   flanks with a polar sweep, are sucked in with the driver's inhale and blasted back out as it kicks
 *   to full size — the speaker kicks itself into existence.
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

// ---- look -------------------------------------------------------------------------------
export const LOOK = {
  ring: {
    R: 214, // outer edge radius (a true circle, except where the end needle slips inside)
    w: [14, 66], // brush weight: lit side → shadow side (cosine blend)
    light: 225, // upper-left
    ov: 44, // the two needles overlap this many degrees at the lit side
    tipLen: 74, // needle taper length (deg)
    tipPow: 0.9,
    pass: 22, // the end needle runs this far inside the start needle
    passLead: 40, // ...starting to slip inward this many degrees before the overlap
    hov: 14, // hidden overlap of the two pieces at the shadow side
    htaper: 8,
  },
  cap: { r: 58, shift: 0.55, ov: 10 },
  wavePow: 0.75,
  // shockwave conveyor: values at ages 0 (born at the roll), 0.25 (inner rest), 0.75 (outer rest), 0.9, 1 (gone)
  track: {
    age: [0, 0.25, 0.75, 0.9, 1],
    X: [262, 304, 380, 424, 460], // apex distance from the driver centre (born clear of the jolted roll)
    rho: [236, 178, 214, 250, 280], // own radius of curvature: deep logo-like crescents, flattening as they fly
    a: [34, 58, 54, 46, 38], // half-span on its own circle (deg)
    T: [0, 58, 42, 28, 0], // belly weight: fat when fired, thinning as it flies (unlike the logo / a broadcast glyph)
  },
  rest: [0.25, 0.75], // inner, outer
};

// ---- geometry -----------------------------------------------------------------------------
const ringW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;
const prof = (s, pow) => Math.sin(Math.PI * clamp01(s)) ** pow;

/** Brush crescent facing `side` (0 right, 180 left): outer edge a circle of radius rho, apex X from C. */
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

/** The ensō stroke: angle runs S → E = S + 360 + ov; M is the shadow side where the two pieces join. */
const stroke = (rg) => ({ S: rg.light - rg.ov / 2, E: rg.light + 360 + rg.ov / 2, M: rg.light + 180 });
/** Piece spans: "head" = S → M+hov (needle on the lit side, over the top, to the shadow belly), "tail" = M-hov → E. */
function pieceSpan(part, rg) {
  const { S, E, M } = stroke(rg);
  return part === "head" ? [S, M + rg.hov] : [M - rg.hov, E];
}
/** Rest-invariant per-angle stroke data (envelope and outer radius), fixed to the rest light so live() is exact. */
function strokeAt(a, part, rg) {
  const { S, E, M } = stroke(rg);
  const needle = (d) => Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, d) / rg.tipLen)) ** rg.tipPow; // sharp tip, C1 into full weight
  let env = Math.min(needle(a - S), needle(E - a));
  if (part === "head") env = Math.min(env, Math.min(1, Math.max(0, M + rg.hov - a) / rg.htaper) ** 0.5);
  else env = Math.min(env, Math.min(1, Math.max(0, a - (M - rg.hov)) / rg.htaper) ** 0.5);
  const passStart = E - rg.ov - rg.passLead;
  const ro = rg.R - rg.pass * smooth((a - passStart) / (rg.ov + rg.passLead * 0.6));
  return { env, ro };
}
function rollPiece(part, rg, light, wts, steps = 520) {
  const [a0, a1] = pieceSpan(part, rg);
  const out = [];
  const inn = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const { env, ro } = strokeAt(a, part, rg);
    out.push(polar(ro, a));
    inn.push(polar(ro - ringW(a, light, wts) * env, a));
  }
  return [...out, ...inn.reverse()];
}

/** Cap half: a D (half disc running ov° past the vertical; its chord hides under the other half). */
function capHalf(side, r, c, ov, n = 200) {
  const a0 = side < 0 ? 90 - ov : -90 - ov;
  const a1 = side < 0 ? 270 + ov : 90 + ov;
  return Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + ((a1 - a0) * i) / n, c));
}

/** Conveyor lookup. R-like keys: cubic Hermite. T: swells after birth, thins at the end, and is exactly 0 round the wrap. */
function track(key, age, o = LOOK) {
  const A = o.track.age;
  const V = o.track[key];
  const x = clamp01(age);
  let i = 0;
  while (i < A.length - 2 && x > A[i + 1]) i++;
  const u = (x - A[i]) / (A[i + 1] - A[i]);
  if (key === "T") {
    let v;
    if (i === 0) v = lerp(V[0], V[1], smooth(u));
    else if (i === A.length - 2) v = lerp(V[i], V[i + 1], u * u);
    else v = lerp(V[i], V[i + 1], smooth(u));
    return v * presence(x);
  }
  if (key === "a") return hermite(A, V, i, u) * (0.4 + 0.6 * presence(x)); // born short, dissipates short
  return hermite(A, V, i, u);
}
/** 0 round the wrap (ages ≥ 0.97 or ≤ 0.02), 1 in between (incl. both rest slots): a wave only exists away from the wrap. */
const presence = (x) => smooth((x - 0.02) / 0.1) * smooth((0.97 - x) / 0.2);
function hermite(A, V, i, u) {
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
  const deep = 1 - 0.3 * kick + 0.3 * suck; // roll weight factor: shadow side never below 0.7 of rest
  const light = o.ring.light + swing;
  const wts = [o.ring.w[0] * Math.sqrt(deep), o.ring.w[1] * deep];
  const capC = polar(((wts[1] - wts[0]) / 2) * o.cap.shift * scale, light);
  const capR = o.cap.r * scale * (1 + 0.3 * kick - 0.24 * suck); // ≤ 1.3× on the hit
  return { scale, light, wts, capC, capR };
}

// ---- build -----------------------------------------------------------------------------------
export function build(state = {}, o = LOOK) {
  const { phi = 0, airW = 1 } = state;
  const dv = driver(state, o);
  const roll = (part) => transform(rollPiece(part, o.ring, dv.light, dv.wts), { origin: C, scale: dv.scale });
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
    { outline: roll("tail"), origin: C, meta: { role: "roll", part: "tail" } }, // L2 → lower-left (ends in the inner needle)
    { outline: roll("head"), origin: C, meta: { role: "roll", part: "head" } }, // R2 → upper-right (starts with the outer needle)
    { outline: capHalf(-1, dv.capR, dv.capC, o.cap.ov), origin: dv.capC, meta: { role: "cap", side: -1 } },
    { outline: capHalf(1, dv.capR, dv.capC, o.cap.ov), origin: dv.capC, meta: { role: "cap", side: 1 } },
  ];
}

// ---- live: rest point -> live point (the runtime's point() hook) -------------------------------
export function live(state, meta, x, y, o = LOOK) {
  const { phi = 0, airW = 1 } = state;
  const rest = driver({}, o);
  const now = driver(state, o);
  if (meta.role === "cap") {
    const k = now.capR / rest.capR;
    return [now.capC[0] + (x - rest.capC[0]) * k, now.capC[1] + (y - rest.capC[1]) * k];
  }
  if (meta.role === "roll") {
    const rg = o.ring;
    const th = Math.atan2(y - CY, x - CX) / D;
    const r = Math.hypot(x - CX, y - CY);
    const [a0, a1] = pieceSpan(meta.part, rg);
    let a = th;
    while (a < a0 - 1e-6) a += 360;
    while (a > a1 + 1e-6) a -= 360;
    const { env, ro } = strokeAt(a, meta.part, rg);
    const w0 = ringW(a, rest.light, rest.wts) * env;
    const f = w0 > 1e-6 ? clamp01((ro - r) / w0) : 0; // 0 outer edge … 1 inner edge
    const w1 = ringW(a, now.light, now.wts) * env;
    return polar((ro - f * w1) * now.scale, th);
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
  return polar(w1.rho - f * w1.T * prof(s, o.wavePow), meta.side - w1.a + 2 * w1.a * s, k1);
}

// ---- hold ------------------------------------------------------------------------------------------
export const POSES = {
  rest: {},
  // anticipation: cone sucked deep (cap 0.8×, roll fattens), driver draws in; the old outer wave is sucked away
  inhale: { push: -0.8, scale: 0.955, phi: 0.24 },
  // the hit: cap punches out 1.3×, roll thins (shadow 0.7), driver jolts 1.07×, shadow swings; a FAT new wave is
  // blasted off the roll while the previous one is thrown to the outer slot
  kick: { push: 1, scale: 1.07, phi: 0.4, airW: 1.3, swing: -14 },
  // follow-through: cone rings back past rest; both waves glide into their slots
  rebound: { push: -0.25, scale: 0.985, phi: 0.5, airW: 1, swing: 6 },
  // the second, smaller push fires the next wave, so the back half of the bar is never dead
  push2: { push: 0.45, scale: 1.03, phi: 0.88, airW: 1.12, swing: -6 },
  settle: { push: -0.08, scale: 0.997, phi: 0.97, swing: 2 },
};
const KEYS = [
  [0, POSES.rest],
  [0.14, POSES.inhale],
  [0.24, POSES.kick],
  [0.42, POSES.rebound],
  [0.6, POSES.push2],
  [0.8, POSES.settle],
  [1, { phi: 1 }],
];
/** Preview beat timeline: t in beats; phi advances exactly 1 per beat, so every beat ends on the rest pose. */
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
  out.phi += beat;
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

// ---- transit ------------------------------------------------------------------------------------------
/** Cyclic shift / reversal of b that best matches a (least squared travel). */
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
function polarOf(pts, c) {
  let prev = null;
  return pts.map(([x, y]) => {
    let t = Math.atan2(y - c[1], x - c[0]) / D;
    if (prev !== null) t = prev + wrap180(t - prev);
    prev = t;
    return [Math.hypot(x - c[0], y - c[1]), t];
  });
}
/** Polar morph a -> b (same indexing) about c: radii and unwrapped angles interpolate, so arcs sweep instead of cutting chords. */
function polarMorph(a, b, c = C) {
  const pa = polarOf(a, c);
  const pb = polarOf(b, c);
  const mid = a.length >> 1;
  const off = Math.round((pb[mid][1] - pa[mid][1] - wrap180(pb[mid][1] - pa[mid][1])) / 360) * 360;
  return (g) => pa.map(([ra, ta], k) => polar(ra + (pb[k][0] - ra) * g, ta + (pb[k][1] - off - ta) * g, c));
}
const centroid = (pts) => pts.reduce((s, q) => [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length], [0, 0]);
const win = (p, [a, b]) => smooth((p - a) / (b - a));
const bump = (p, a, b) => (p <= a || p >= b ? 0 : Math.sin((Math.PI * (p - a)) / (b - a)) ** 2);

export const TIMING = {
  waves: [0.0, 0.62],
  form: [0.04, 0.2], // the middle pair eases into proto-crescents of the roll family...
  close: [0.1, 0.7], // ...whose tips then race round the cone until they overlap (ensō closes)
  sink: [0.0, 0.25], // the innermost pair shrinks into a mini "( )" at the cap centre and vanishes...
  bloom: [0.23, 0.78], // ...and the cap blooms out of that point, punching past full size
  bloomOver: 0.3,
  part: 0.12, // waves part outward while the roll forms
  inhale: 0.06, // ...then get sucked in as the driver inhales
  draw: 0.12, // the driver forms drawn in (inhaled)...
  kick: 0.06, // ...then kicks out to full size
};

/** Per-point stroke coordinates of a REST roll outline: angle along the stroke, s (0..1 along the piece), f (0 outer … 1 inner). */
function strokeCoords(pts, part, o = LOOK) {
  const rg = o.ring;
  const rest = driver({}, o);
  const [a0, a1] = pieceSpan(part, rg);
  return pts.map(([x, y]) => {
    let a = Math.atan2(y - CY, x - CX) / D;
    while (a < a0 - 1e-6) a += 360;
    while (a > a1 + 1e-6) a -= 360;
    const { env, ro } = strokeAt(a, part, rg);
    const w = ringW(a, rest.light, rest.wts) * env;
    const r = Math.hypot(x - CX, y - CY);
    return { a, s: clamp01((a - a0) / (a1 - a0)), f: w > 1e-6 ? clamp01((ro - r) / w) : 0, ro, w };
  });
}
/**
 * The roll while it forms, at closure g. At g = 0 it is the logo's own crescent: a half-ellipse
 * (deep 224, tall 113, tips at 102 from C, belly 87 — L2/R2 measured), tips curling toward the
 * centre. As g grows the ellipse rounds out into the ring's circle, its centre slides onto C and the
 * piece turns to its place, so the "( )" pair's tips reach round and overlap: the ensō closes.
 * Per-point (s, f) are the rest outline's own, so g = 1 reproduces it exactly.
 */
const PROTO = { X: 326, rx: 224, ry: 113, h: 90, W: 87, pow: 0.7, reach: 14 };
function rollAt(coords, part, g, o = LOOK) {
  const rg = o.ring;
  const [a0, a1] = pieceSpan(part, rg);
  const c1 = (a0 + a1) / 2;
  const side = part === "tail" ? 180 : 0; // L2 sits on the left, R2 on the right
  const c = lerp(c1 + wrap180(side - c1), c1, g); // the near way round
  const h = lerp(PROTO.h, (a1 - a0) / 2, g) + PROTO.reach * Math.sin(Math.PI * g); // tips reach past their mark, then settle
  const rx = lerp(PROTO.rx, rg.R, g);
  const ry = lerp(PROTO.ry, rg.R, g);
  const k = polar(lerp(PROTO.X - PROTO.rx, 0, g), c);
  const gw = smooth(g);
  const cs = Math.cos(c * D);
  const sn = Math.sin(c * D);
  return coords.map(({ s, f, ro, w }) => {
    const W = lerp(PROTO.W * Math.sin(Math.PI * s) ** PROTO.pow, w, gw);
    const inset = g * (rg.R - ro);
    const ex = rx - inset - f * W;
    const ey = ry - inset - f * W * (ry / rx);
    const ph = (s - 0.5) * 2 * h * D;
    const u = ex * Math.cos(ph);
    const v = ey * Math.sin(ph);
    return [k[0] + u * cs - v * sn, k[1] + u * sn + v * cs];
  });
}

export function makeTransit(T = TIMING) {
  const cache = new Map();
  return (pIn, a, b, i) => {
    const p = clamp01(pIn);
    if (p >= 1) return b;
    if (!cache.has(i)) {
      if (i <= 3) cache.set(i, { morph: polarMorph(a, correspond(a, b)) });
      else if (i <= 5) {
        const part = i === 4 ? "tail" : "head";
        const coords = strokeCoords(b, part);
        cache.set(i, { part, coords });
      } else cache.set(i, { ca: centroid(a), cb: driver().capC }); // both halves bloom about the cap's own centre
    }
    const st = cache.get(i);
    const breathe = 1 - T.inhale * bump(p, 0.3, 0.72) + 0.04 * bump(p, 0.7, 1);
    if (i <= 3) return transform(st.morph(win(p, T.waves)), { origin: C, scale: breathe * (1 + T.part * bump(p, 0, 0.58)) });
    const kick = 1 - T.draw * bump(p, 0.12, 0.8) + T.kick * bump(p, 0.68, 1);
    if (i <= 5) {
      const e = win(p, T.form);
      const g = win(p, T.close);
      const shape = rollAt(st.coords, st.part, g);
      const pts = e >= 1 ? shape : a.map((q, k) => [lerp(q[0], shape[k][0], e), lerp(q[1], shape[k][1], e)]);
      return transform(pts, { origin: C, scale: kick });
    }
    if (p < T.bloom[0]) {
      const g = win(p, T.sink);
      return transform(a, { origin: st.ca, scale: Math.max(0.012, 1 - g), dx: (st.cb[0] - st.ca[0]) * g, dy: (st.cb[1] - st.ca[1]) * g });
    }
    const g = win(p, T.bloom);
    return transform(b, { origin: st.cb, scale: kick * Math.max(0.012, g + T.bloomOver * Math.sin(Math.PI * g)) });
  };
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: pieces(POSES.rest) },
    { label: "inhale", pieces: pieces(POSES.inhale) },
    { label: "KICK", pieces: pieces(POSES.kick) },
    { label: "rebound", pieces: pieces(POSES.rebound) },
    { label: "push 2", pieces: pieces(POSES.push2) },
  ],
  transit: makeTransit(),
};
