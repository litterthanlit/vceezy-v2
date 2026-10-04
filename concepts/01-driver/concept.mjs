// "Driver, evolved" — BASS as a subwoofer front plate in VCEEZY brush language.
//
//   L0 / R0  →  superellipse plate frame (two seamless halves)
//   L1 R1 L2 R2 → four corner screws (pinwheel: each crescent swirls
//               clockwise into its corner — L1→TL, L2→TR, R1→BR, R2→BL)
//   L3       →  the surround: one lit brush stroke round the cone. Its outer
//               edge is a true circle (glued to the frame); its weight grows
//               inward from a hairline at the upper-left (toward the light)
//               to a heavy crescent at the lower-right — a logo crescent
//               closed into a ring, which makes the cone read as a recessed,
//               lit bowl instead of a flat bullseye.
//   R3       →  the dust cap (solid).
import { C, CX, CY, disc, transform, lerpPts, clamp01 } from "./lib.mjs";

export const DEFAULTS = {
  S: 230, // frame half-size (centreline)
  n: 6.5, // superellipse exponent (2 = circle, ∞ = square): a machined plate, not an app-icon squircle
  frameW: 28,
  screwR: 24,
  screwD: 160,
  surR: 150, // surround centreline radius at its heaviest; outer edge = surR + surW[1] / 2
  surW: [12, 74], // [hairline toward the light, heaviest opposite]
  capR: 62,
  light: 225, // degrees (screen-clockwise, 0 = right): the hairline side
};

/** Brush whose width is a function of the centreline point and its length fraction. */
function brushAt(centre, wfn) {
  const cum = [0];
  for (let i = 1; i < centre.length; i++) cum.push(cum[i - 1] + Math.hypot(centre[i][0] - centre[i - 1][0], centre[i][1] - centre[i - 1][1]));
  const total = cum[cum.length - 1];
  const L = [];
  const R = [];
  centre.forEach((p, i) => {
    const a = centre[Math.max(i - 1, 0)];
    const b = centre[Math.min(i + 1, centre.length - 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const w = wfn(p, cum[i] / total) / 2;
    L.push([p[0] + nx * w, p[1] + ny * w]);
    R.push([p[0] - nx * w, p[1] - ny * w]);
  });
  return [...L, ...R.reverse()];
}

/** Surround weight at angle `deg` for a light at `light`. */
const ringW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos(((deg - light) * Math.PI) / 180))) / 2;

/**
 * Lit surround: one seamless brush stroke round the cone (ends overlap 14° at
 * the hairline so no seam shows). Outer edge is a circle of radius rOut.
 */
function litRing(rOut, w, light) {
  const ov = 14;
  const a0 = light - ov / 2;
  const span = 360 + ov;
  const steps = 300;
  const centre = Array.from({ length: steps + 1 }, (_, i) => {
    const deg = a0 + (span * i) / steps;
    const rr = rOut - ringW(deg, light, w) / 2;
    const t = (deg * Math.PI) / 180;
    return [CX + rr * Math.cos(t), CY + rr * Math.sin(t)];
  });
  return brushAt(centre, (_, s) => ringW(a0 + span * s, light, w));
}

/** Superellipse centreline from angle a0 to a1 (degrees, screen-clockwise). */
function squircle(o, a0, a1, steps = 240) {
  const e = 2 / o.n;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
    const c = Math.cos(t);
    const s = Math.sin(t);
    return [CX + o.S * Math.sign(c) * Math.abs(c) ** e, CY + o.S * Math.sign(s) * Math.abs(s) ** e];
  });
}

/** Frame half facing `side` (-1 left, 1 right); runs 12° past the poles so its tapered tips hide in the other half. */
function frameHalf(o, side) {
  const mid = side < 0 ? 180 : 0;
  const tau = 0.05;
  return brushAt(squircle(o, mid - 102, mid + 102), (_, s) => o.frameW * Math.min(1, s / tau, (1 - s) / tau) ** 0.5);
}

const SCREWS = { 2: [-1, -1], 4: [1, -1], 3: [1, 1], 5: [-1, 1] }; // L1→TL, L2→TR, R1→BR, R2→BL

/**
 * Build the 8 pieces. `k` = hold-motion pose:
 *   cap    dust-cap scale (cone excursion: >1 pushed toward you)
 *   deep   surround weight multiplier (deeper bowl = more shadow)
 *   ring   surround outer-radius scale (rubber ballooning)
 *   swing  degrees the shadow sloshes round (cone rocking)
 *   sq     [sx, sy] squash of the cone assembly
 *   frame / rot / shake   plate scale, rotation, offset (rattle)
 *   pop    screws thrown radially outward (frame flex)
 */
export function build(opts = {}, k = {}) {
  const o = { ...DEFAULTS, ...opts };
  const sq = k.sq ?? [1, 1];
  const sh = k.shake ?? [0, 0];
  const fr = { origin: C, scale: k.frame ?? 1, rotate: k.rot ?? 0, dx: sh[0], dy: sh[1] };
  const cone = { origin: C, scaleX: sq[0], scaleY: sq[1], dx: sh[0] * 0.4, dy: sh[1] * 0.4 };
  const pop = k.pop ?? 0;
  const deep = k.deep ?? 1;
  const w = [o.surW[0] * Math.sqrt(deep), o.surW[1] * deep];
  const rOut = (o.surR + o.surW[1] / 2) * (k.ring ?? 1);
  const sur = transform(litRing(rOut, w, o.light + (k.swing ?? 0)), cone);
  const cap = transform(disc(C, o.capR * (k.cap ?? 1)), cone);
  const screw = ([sx, sy]) => transform(disc([CX + sx * (o.screwD + pop), CY + sy * (o.screwD + pop)], o.screwR), fr);

  const p = new Array(8);
  p[0] = { outline: transform(frameHalf(o, -1), fr), origin: C, meta: { role: "frame", side: -1 } }; // L0
  p[1] = { outline: transform(frameHalf(o, 1), fr), origin: C, meta: { role: "frame", side: 1 } }; // R0
  for (const i of [2, 3, 4, 5]) {
    const c = SCREWS[i];
    p[i] = { outline: screw(c), origin: [CX + c[0] * o.screwD, CY + c[1] * o.screwD], meta: { role: "screw", corner: c } };
  }
  p[6] = { outline: sur, origin: C, meta: { role: "surround", rOut, light: o.light } }; // L3
  p[7] = { outline: cap, origin: C, meta: { role: "cap", r: o.capR } }; // R3
  return p;
}

// Hold motion on a kick: the cone yanks back (bowl deepens, shadow floods in),
// then PUNCHES out (cap balloons, the cone floods with light, rubber
// balloons, the plate jolts and its screws jump), then rings back past rest
// with the shadow sloshing the other way as the cone rocks.
export const POSES = [
  ["rest", {}],
  ["yank back", { cap: 0.6, deep: 1.45, ring: 0.95, frame: 0.955, pop: -8 }],
  ["KICK", { cap: 1.7, deep: 0.7, ring: 1.1, sq: [1.08, 0.93], frame: 1.02, rot: 4, shake: [7, -4], pop: 16, swing: -45 }],
  ["rebound", { cap: 0.84, deep: 1.18, ring: 0.97, sq: [0.95, 1.05], frame: 0.99, rot: -2.5, shake: [-4, 3], swing: 35 }],
];

// ---- transit --------------------------------------------------------------
const centroid = (pts) => pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]);
const ease = (t) => 1 - (1 - t) ** 3;
const SUR_LIGHT = DEFAULTS.light;
const smooth01 = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/**
 * The surround partially drawn: points up to `head` (turn fraction from the
 * light, clockwise) sit on the ring, the last `taper` behind the head narrow
 * to a brush point, and everything beyond waits at the head.
 */
function sweep(b, head, taper) {
  const rOut = DEFAULTS.surR + DEFAULTS.surW[1] / 2;
  const cl = (u) => {
    const deg = SUR_LIGHT + 360 * u;
    const rr = rOut - ringW(deg, SUR_LIGHT, DEFAULTS.surW) / 2;
    return [CX + rr * Math.cos((deg * Math.PI) / 180), CY + rr * Math.sin((deg * Math.PI) / 180)];
  };
  // Stroke parameter of each outline point: its angle from the light,
  // unwrapped along the outline so the seam overlap's second pass reads as
  // the END of the stroke (u ≈ 1.02), not its start.
  const ang = b.map((t) => (((Math.atan2(t[1] - CY, t[0] - CX) * 180) / Math.PI - SUR_LIGHT) / 360 + 2) % 1);
  const v = [ang[0]];
  for (let k = 1; k < b.length; k++) {
    let dv = ang[k] - ang[k - 1];
    dv -= Math.round(dv);
    v.push(v[k - 1] + dv);
  }
  const vMin = Math.min(...v);
  const H = cl(head);
  return b.map((t, k) => {
    const u = v[k] - vMin - 7 / 360; // the stroke starts 7° before the light (seam overlap)
    if (u > head) return H;
    const f = smooth01((head - u) / taper);
    const c = cl(u);
    return [c[0] + (t[0] - c[0]) * f, c[1] + (t[1] - c[1]) * f];
  });
}

export function transit(p, a, b, i) {
  const env = Math.sin(Math.PI * clamp01(p));
  const e = ease(clamp01(p));
  let pts;
  if (i === 6) {
    // Phase A: the crescent gathers into a short seed stroke at the light.
    // Phase B: the seed grows clockwise round the cone, its head tapering to a
    // brush point, until the ring closes on itself.
    const SEED = 0.07;
    const TAPER = 0.14; // turn fraction behind the head that is still tapering
    const A_END = 0.3;
    const head = e < A_END ? SEED : SEED + (1 + TAPER - SEED) * smooth01((e - A_END) / (1 - A_END));
    const swept = sweep(b, head, TAPER);
    pts = e < A_END ? lerpPts(a, sweep(b, SEED, TAPER), smooth01(e / A_END)) : swept;
    pts = transform(pts, { origin: C, scale: 1 - 0.27 * env }); // drawn into the vortex with the plate
  } else if (i === 7) {
    // The cap sinks into the cone centre, then pops out last (overshoot).
    const g = clamp01((e - 0.55) / 0.45);
    const s = Math.max(0.04, g + 0.22 * Math.sin(Math.PI * g));
    const tgt = b.map(([x, y]) => [CX + (x - CX) * s, CY + (y - CY) * s]);
    pts = e < 0.55 ? lerpPts(a, tgt, smooth01(e / 0.55)) : tgt;
  } else {
    const ca = centroid(a);
    const cb = centroid(b);
    // screws condense to dots early so they read as sparks in orbit
    const es = i >= 2 ? smooth01(e / 0.55) : e;
    const rel = lerpPts(a.map(([x, y]) => [x - ca[0], y - ca[1]]), b.map(([x, y]) => [x - cb[0], y - cb[1]]), es);
    let c;
    const rb = Math.hypot(cb[0] - CX, cb[1] - CY);
    if (rb > 60) {
      const ra = Math.hypot(ca[0] - CX, ca[1] - CY);
      const ta = Math.atan2(ca[1] - CY, ca[0] - CX);
      let tb = Math.atan2(cb[1] - CY, cb[0] - CX);
      while (tb < ta - 1e-6) tb += 2 * Math.PI; // always clockwise on screen
      if (tb - ta > 1.75 * Math.PI) tb -= 2 * Math.PI;
      const t = ta + (tb - ta) * e;
      const r = (ra + (rb - ra) * e) * (1 - 0.32 * env);
      c = [CX + r * Math.cos(t), CY + r * Math.sin(t)];
    } else {
      c = [ca[0] + (cb[0] - ca[0]) * e, ca[1] + (cb[1] - ca[1]) * e];
    }
    pts = rel.map(([x, y]) => [x * (1 - 0.25 * env) + c[0], y * (1 - 0.25 * env) + c[1]]);
  }
  return transform(pts, { origin: C, rotate: 34 * env });
}

export const make = (opts = {}) => ({
  pieces: () => build(opts),
  poses: () => POSES.map(([label, k]) => ({ label, pieces: build(opts, k) })),
  transit,
});

export default make();
