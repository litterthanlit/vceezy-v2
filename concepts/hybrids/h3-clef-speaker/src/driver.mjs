// "Driver, evolved" (refined) — BASS as a subwoofer front plate.
//
//   L0 / R0        →  the plate: a machined rounded square — straight edges,
//                     one constant corner radius, one constant weight.
//   L1 L2 R1 R2    →  four screws, each seated dead-centre in a corner radius
//                     (pinwheel: every crescent travels clockwise to a corner).
//   L3             →  the surround: a fat rubber roll lit from the upper-left.
//                     Outer edge a true circle (glued to the plate); weight
//                     grows from the lit side to a heavy shadow crescent at
//                     the lower-right — one logo crescent closed into a ring.
//   R3             →  the cone: dust cap + a thin cone lip ring, so the read is
//                     surround → gap → cone → cap (a driver, not a bullseye).
//                     Cap and lip share one outline via a zero-width radial
//                     slit whose junctions sit exactly on the engine's 128
//                     resample positions (no wedge).
//
// Transit: a half-turn vortex. Every crescent stays rigid while the whole
// logo is sucked inward and spun clockwise; then the outer arcs bend into the
// plate halves, the middle crescents condense into screws and orbit to their
// corners, the inner left crescent opens both arms round the cone into the
// surround, and the cone punches out of the centre last (overshoot).
//
// Runtime notes:
//   • The assembly turns 180° on the way in, so each piece lands on the side
//     OPPOSITE its logo crescent (L0 → right plate half, etc.). The build step
//     should align each target against the logo rotated 180° (transit() does
//     this itself via correspond()); then blend() is the per-point code below.
//   • Hold loop: drive point() with live() — five numbers per frame (cone,
//     deep, cap, swing; plate/screws never move). Never tween POSES outlines.
//   • Cone piece (R3) point roles: r ≤ capR → cap, r ≥ lip inner → lip, else
//     slit (see live()). Keep that classification from the rest outline.
import { CX, CY, brush, transform, resampleClosed, align, flattenPath, logoPaths } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

const C = [CX, CY];
const D = Math.PI / 180;
const N = 128;
const polar = (r, deg, c = C) => [c[0] + r * Math.cos(deg * D), c[1] + r * Math.sin(deg * D)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const lenOf = (pts, closed = false) => {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (closed) s += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
  return s;
};

export const DEFAULTS = {
  S: 240, // plate half-size (stroke centreline)
  Rc: 66, // plate corner radius (centreline); screws sit at its centre
  fw: 26, // plate weight
  seamExt: 46, // each plate half runs this far past the vertical centre line…
  tipLen: 46, // …tapering to a point under the other half from the centre line on (no coincident edges)
  screwR: 31, // seated in the corner radius: an even 22-unit ring of air round each screw
  surR: 184, // surround outer edge (a true circle)
  surW: [24, 72], // surround weight [lit side, shadow side]
  light: 225, // light direction (degrees, screen-clockwise, 0 = right)
  surOv: 14, // surround stroke overlaps itself this much at the lit side
  lipR: 100, // cone lip outer edge
  lipW: 12,
  capR: 56,
  bridge: 225, // angle of the cap→lip slit (hidden: zero width)
  spin: 180, // degrees the assembly turns on the way in
  screwMap: "innerLong",
};

/** Ring weight at angle `deg`: w0 facing `light`, w1 opposite (cosine blend). */
const ringW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;

// ---- geometry -----------------------------------------------------------------

/** Plate half facing `side` (-1 left, 1 right): true rounded square, constant weight. */
function plateHalf(o, side, k = {}) {
  const h = o.S;
  const r = o.Rc;
  const cl = [];
  const seg = (a, b, n) => {
    for (let i = cl.length ? 1 : 0; i <= n; i++) cl.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  };
  const corner = (c, a0, a1, n) => {
    for (let i = 1; i <= n; i++) cl.push(polar(r, a0 + ((a1 - a0) * i) / n, c));
  };
  seg([CX + o.seamExt, CY - h], [CX - h + r, CY - h], 80);
  corner([CX - h + r, CY - h + r], 270, 180, 90);
  seg(cl[cl.length - 1], [CX - h, CY + h - r], 120);
  corner([CX - h + r, CY + h - r], 180, 90, 90);
  seg(cl[cl.length - 1], [CX + o.seamExt, CY + h], 80);
  const tl = o.tipLen / lenOf(cl);
  const half = brush(cl, (s) => o.fw * Math.min(1, s / tl, (1 - s) / tl) ** 0.6);
  const placed = side < 0 ? half : half.map(([x, y]) => [2 * CX - x, y]);
  return transform(placed, { origin: C, dx: k.jx ?? 0, dy: k.jy ?? 0 });
}

const screwAt = (o, corner, k = {}) => {
  const d = o.S - o.Rc;
  const c = [CX + corner[0] * d + (k.jx ?? 0), CY + corner[1] * d + (k.jy ?? 0)];
  return Array.from({ length: 160 }, (_, i) => polar(o.screwR, (360 * i) / 160, c));
};

/**
 * Surround: one brush stroke round the cone whose outer edge is the circle R
 * and whose weight follows the light. Its blunt ends overlap `ov`° at the lit
 * side, each hidden inside the other.
 */
function surround(R, W, light, ov, steps = 360) {
  const a0 = light - ov / 2;
  const out = [];
  const inn = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((360 + ov) * i) / steps;
    const ins = INSET * seamInset(a - a0, ov);
    out.push(polar(R - ins, a));
    inn.push(polar(R - ringW(a, light, W) + ins, a));
  }
  return [...out, ...inn.reverse()];
}

/**
 * Where a looped stroke overlaps itself, the FIRST pass is inset a hair so
 * the two passes never share an edge (shared edges anti-alias twice and the
 * seam reads as a darker tick). 1 at the blunt start, easing to 0 by the end
 * of the overlap, where the second pass's blunt end sits inside it.
 */
const INSET = 2.2;
const seamInset = (da, ov) => (da >= ov ? 0 : 1 - smooth((da - 0.1 * ov) / (0.8 * ov)));

/**
 * Cone: dust cap + lip ring as ONE outline. Path (closed):
 *   J1 → stub into the cap and back → cap circle → slit J1→J2 → whole lip
 *   loop from J2 → slit back to J1.
 * Every corner that touches white (J1 after the cap, J2 both times) lands on
 * an exact multiple of the 128-point resample spacing, so the slit stays
 * zero-width once the engine resamples it. Corners inside ink don't matter.
 */
function cone(o, k = {}, fixed = null) {
  const capR = o.capR * (k.cap ?? 1);
  const lipR = o.lipR * (k.cone ?? 1);
  const lipW = o.lipW * (k.cone ?? 1);
  const lipIn = lipR - lipW;
  const th = o.bridge;
  const J1 = polar(capR, th);
  const capCircle = Array.from({ length: 241 }, (_, i) => polar(capR, th + (360 * i) / 240)); // J1 … J1
  const capLen = 2 * Math.PI * capR;
  const gap = lipIn - capR;
  // lip loop through J2 (angle th + dth on the inner edge), overlap tuned to length
  const lipLoop = (ov, dth) => {
    // brush loop: outer edge th2 - ov/2 → th2 + 360 + ov/2, blunt ends overlapped
    const th2 = th + dth;
    const a0 = th2 + 180 - ov / 2; // seam opposite the bridge
    const out = [];
    const inn = [];
    const steps = 360;
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((360 + ov) * i) / steps;
      const ins = Math.min(INSET, lipW * 0.2) * seamInset(a - a0, ov);
      out.push(polar(lipR - ins, a));
      inn.push(polar(lipIn + ins, a));
    }
    // inner edge reversed runs a0+360+ov → a0; J2 (th2) lies in it at angle th2 + 360 (unwrapped) — split there
    const innRev = inn.reverse();
    const loop = [...out, ...innRev];
    // find the inner vertex at th2: it's at index out.length + (steps - (th2 + 360 - a0) / (360 + ov) * steps)
    const jf = steps - ((th2 + 360 - a0) / (360 + ov)) * steps;
    const j = out.length + Math.round(jf);
    const J2 = polar(lipIn, th2);
    loop[j] = J2; // snap (steps chosen so this vertex is exactly at th2)
    return { pts: [...loop.slice(j), ...loop.slice(0, j)], J2 };
  };
  // Solve spacing: total = a*sp (cap+stub) + 2*b*sp (slit) + c*sp (lip) = 128*sp.
  // A pose reuses the rest pose's counts (a, b, c), so sample k is the same
  // feature in every pose (pose outlines stay index-compatible).
  const OV_MIN = 36; // long overlap: the resampled blunt ends sit deep inside each other
  const slant = (slit) => {
    const cosd = (lipIn * lipIn + capR * capR - slit * slit) / (2 * lipIn * capR);
    return cosd > 1 || cosd < -1 ? null : Math.acos(cosd) / D;
  };
  let best = null;
  if (fixed) {
    const { a, b, c } = fixed;
    // smallest spacing that fits every segment (lip length barely depends on the slant)
    let sp = Math.max((capLen + 2) / a, (gap + 0.5) / b);
    for (let it = 0; it < 4; it++) sp = Math.max(sp, lenOf(lipLoop(OV_MIN, slant(b * sp) ?? 0).pts, true) / c);
    best = { sp, dth: slant(b * sp), a, b, c };
  } else {
    const b = 3;
    for (let sp = 9; sp < 30 && !best; sp += 0.01) {
      if (b * sp < gap) continue;
      const dth = slant(b * sp);
      if (dth === null) continue;
      const c = Math.ceil(lenOf(lipLoop(OV_MIN, dth).pts, true) / sp);
      const a = Math.ceil((capLen + 2) / sp);
      if (a + 2 * b + c <= N) best = { sp, dth, a: N - 2 * b - c, b, c };
    }
  }
  const { sp, dth, a, b, c } = best;
  // tune the lip overlap so its loop is exactly c*sp
  let lo = OV_MIN;
  let hi = OV_MIN + 40;
  for (let it = 0; it < 60; it++) {
    const mid = (lo + hi) / 2;
    if (lenOf(lipLoop(mid, dth).pts, true) < c * sp) lo = mid;
    else hi = mid;
  }
  const lip = lipLoop((lo + hi) / 2, dth);
  // stub into the cap so cap part is exactly a*sp; zig-zag along the bridge radius if long
  let stubLen = a * sp - capLen;
  const stub = [];
  const depth = capR * 0.85;
  const inward = (dist) => polar(capR - dist, th);
  while (stubLen > 1e-9) {
    const leg = Math.min(stubLen / 2, depth);
    stub.push(inward(leg)); // in
    stub.push(J1); // back out to J1
    stubLen -= 2 * leg;
  }
  const slitPts = (from, to) => Array.from({ length: b * 4 }, (_, i) => [from[0] + ((to[0] - from[0]) * (i + 1)) / (b * 4), from[1] + ((to[1] - from[1]) * (i + 1)) / (b * 4)]);
  const J2 = lip.J2;
  // closed path, starting at J1 (resample index 0 lands on it)
  const path = [J1, ...stub, ...capCircle.slice(1), ...slitPts(J1, J2), ...lip.pts.slice(1), J2, ...slitPts(J2, J1).slice(0, -1)];
  return { pts: path, sp, capR, lipR, lipIn, J1, J2, counts: { a, b, c } };
}

// Co-rotating frame (before the half-turn). Pinwheel: every crescent runs clockwise to its corner.
const SCREW_MAPS = {
  innerLong: { 2: [-1, -1], 4: [1, -1], 3: [1, 1], 5: [-1, 1] }, // L1→TL (+45°), L2→TR (+135°)
  outerLong: { 4: [-1, -1], 2: [1, -1], 5: [1, 1], 3: [-1, 1] }, // L2→TL (+45°), L1→TR (+135°)
};

/** The 8 pieces, at rest or in a hold pose `k` (cone excursion etc.). */
export function build(opts = {}, k = {}) {
  const o = { ...DEFAULTS, ...opts };
  const flip = Math.round(o.spin / 180) % 2 === 1 ? -1 : 1; // half-turn: everything lands opposite
  const p = new Array(8);
  p[0] = { outline: plateHalf(o, -flip, k), origin: C, meta: { role: "plate" } };
  p[1] = { outline: plateHalf(o, flip, k), origin: C, meta: { role: "plate" } };
  for (const i of [2, 3, 4, 5]) {
    const c = SCREW_MAPS[o.screwMap][i].map((v) => v * flip);
    p[i] = { outline: screwAt(o, c, k), origin: [CX + c[0] * (o.S - o.Rc), CY + c[1] * (o.S - o.Rc)], meta: { role: "screw", corner: c } };
  }
  const cone_ = k.cone ?? 1;
  const deep = k.deep ?? 1;
  const W = [o.surW[0] * Math.sqrt(deep) * cone_, o.surW[1] * deep * cone_];
  p[6] = { outline: surround(o.surR * cone_, W, o.light + (k.swing ?? 0), o.surOv), origin: C, meta: { role: "surround" } };
  const cn = cone(o, k, Object.keys(k).length ? cone(o).counts : null);
  p[7] = { outline: cn.pts, origin: C, meta: { role: "cone", capR: cn.capR, lipIn: cn.lipIn, lipR: cn.lipR } };
  return p;
}

// ---- hold motion -------------------------------------------------------------
//
// A pose is five numbers. live() maps a REST point to its live position, so
// the runtime's point() hook drives the loop continuously (never tween pose
// outlines):
//   plate, screws   rigid — they never move or bend
//   surround        each point keeps its angle θ (fixed index → angle) and its
//                   fraction f across the stroke; radius and weight are
//                   regenerated from (cone, deep, light + swing)
//   cone            cap points scale about the dead centre (cap is locked
//                   there); lip points scale with the cone; slit points ride
//                   the radius between them, so the slit stays zero-width.
export const POSE_KEYS = { cone: 1, deep: 1, cap: 1, swing: 0 };

export function live(opts, k, role, x, y) {
  const o = { ...DEFAULTS, ...opts };
  const q = { ...POSE_KEYS, ...k };
  if (role === "plate" || role === "screw") return [x, y];
  const dx = x - CX;
  const dy = y - CY;
  const th = Math.atan2(dy, dx) / D;
  const r = Math.hypot(dx, dy);
  const at = (rr) => [CX + rr * Math.cos(th * D), CY + rr * Math.sin(th * D)];
  if (role === "surround") {
    const w = ringW(th, o.light, o.surW);
    const f = (r - (o.surR - w)) / w; // 0 inner … 1 outer
    const R2 = o.surR * q.cone;
    const w2 = ringW(th, o.light + q.swing, [o.surW[0] * Math.sqrt(q.deep), o.surW[1] * q.deep]) * q.cone;
    return at(R2 - w2 + f * w2);
  }
  // cone: cap | slit | lip
  const lipIn = o.lipR - o.lipW;
  if (r <= o.capR + 0.01) return at(r * q.cap);
  if (r >= lipIn - 0.01) return at(r * q.cone);
  const f = (r - o.capR) / (lipIn - o.capR);
  return at(o.capR * q.cap + f * (lipIn * q.cone - o.capR * q.cap));
}

// The kick: the cone yanks back (everything inside the plate draws in, cap
// sinks), PUNCHES out (cone + surround 1.12×, cap balloons 1.5×, the rubber
// stretches thin as light floods the bowl, shadow swings 15°), then rings
// back past rest. The plate and screws never move.
export const POSES = [
  ["rest", {}],
  ["yank back", { cone: 0.93, deep: 1.0, cap: 0.68 }],
  ["KICK", { cone: 1.12, deep: 0.6, cap: 1.5, swing: -15 }],
  ["rebound", { cone: 0.97, deep: 1.05, cap: 0.86, swing: 10 }],
];

// ---- transit -----------------------------------------------------------------

const win = (p, [a, b]) => smooth((p - a) / (b - a));
const centroid = (pts) => pts.reduce((s, q) => [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length], [0, 0]);

/** Best cyclic shift (and direction) so a[k] ↔ b[σ(k)]. Returns b re-indexed. */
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

/** Unwrapped polar coordinates of an outline (angles continuous along it). */
function polarOf(pts) {
  let prev = null;
  return pts.map(([x, y]) => {
    let t = Math.atan2(y - CY, x - CX) / D;
    if (prev !== null) t = prev + wrap180(t - prev);
    prev = t;
    return [Math.hypot(x - CX, y - CY), t];
  });
}

/** Polar morph a → b (same indexing): radii and unwrapped angles interpolate, so arcs sweep instead of cutting chords. */
function polarMorph(a, b) {
  const pa = polarOf(a);
  const pb = polarOf(b);
  const mid = a.length >> 1;
  const off = Math.round((pb[mid][1] - pa[mid][1] - wrap180(pb[mid][1] - pa[mid][1])) / 360) * 360;
  return (g) => pa.map(([ra, ta], k) => polar(ra + (pb[k][0] - ra) * g, ta + (pb[k][1] - off - ta) * g));
}

export const TIMING = {
  spinPow: 4, // spin(p) = 1 - (1-p)^n (1 + n p)
  zMin: 0.4, // deepest vortex pull
  pz: 0.32, // …reached here
  inPow: 1.4,
  bloom: 0.8, // full size again by here
  rigid: 0.32, // every crescent stays rigid until here
  plate: [0.34, 0.86],
  surround: [0.36, 0.9],
  screwShape: [0.34, 0.74],
  spark: 0.24, // crescent size (vs the logo's) when it starts rounding into a screw
  sparkBy: 0.4, // …reached this far into screwShape
  screwOrbit: [0.3, 0.86],
  sink: [0.3, 0.52], // inner right crescent sinks into the centre
  pop: [0.54, 0.96], // cone punches out
  popOver: 0.24,
};

export function makeTransit(opts = {}) {
  const o = { ...DEFAULTS, ...opts };
  const cache = new Map();
  const T = { ...TIMING, ...(opts.timing ?? {}) };
  // Spin: gentle start, fastest while the logo is small (rigid), long settle while the speaker forms.
  const spinOf = (p) => {
    const x = clamp01(p);
    return 1 - (1 - x) ** T.spinPow * (1 + T.spinPow * x);
  };
  // Vortex pull: the logo is sucked in fast, then the speaker blooms back out to full size.
  const zoomOf = (p) => {
    const x = clamp01(p);
    const dip = x < T.pz ? Math.sin((Math.PI / 2) * (x / T.pz)) ** T.inPow : 1 - smooth((x - T.pz) / (T.bloom - T.pz));
    return 1 - (1 - T.zMin) * dip;
  };
  const prep = (a, b, i) => {
    const key = i;
    if (cache.has(key)) return cache.get(key);
    const bR = transform(b, { origin: C, rotate: -o.spin }); // target in the co-rotating frame
    let st;
    if (i <= 1 || i === 6) {
      const bs = correspond(a, bR);
      st = { morph: polarMorph(a, bs) };
    } else if (i <= 5) {
      const ca = centroid(a);
      const cb = centroid(bR);
      const relA = a.map(([x, y]) => [x - ca[0], y - ca[1]]);
      const relB = correspond(relA, bR.map(([x, y]) => [x - cb[0], y - cb[1]]));
      const ra = Math.hypot(ca[0] - CX, ca[1] - CY);
      const rb = Math.hypot(cb[0] - CX, cb[1] - CY);
      const ta = Math.atan2(ca[1] - CY, ca[0] - CX) / D;
      let tb = Math.atan2(cb[1] - CY, cb[0] - CX) / D;
      while (tb < ta) tb += 360; // always clockwise
      st = { relA, relB, ra, rb, ta, tb };
    } else {
      st = { bR };
    }
    cache.set(key, st);
    return st;
  };
  return (p, a, b, i) => {
    const st = prep(a, b, i);
    const z = zoomOf(p);
    const phi = o.spin * spinOf(p);
    let M;
    if (i <= 1) {
      M = st.morph(win(p, T.plate)); // rigid, then the arcs bend into the plate
    } else if (i <= 5) {
      // rigid crescents orbit with the vortex; from 0.3 they condense into screws and run to their corners
      // the crescent shrinks INTACT into a spark (a tiny crescent), and only rounds into the screw near its corner
      const g = win(p, T.screwShape);
      const shrink = 1 - (1 - T.spark) * smooth(g / T.sparkBy);
      const round = smooth((g - 0.45) / 0.55);
      const go = win(p, T.screwOrbit);
      const t = st.ta + (st.tb - st.ta) * go;
      const r = st.ra + (st.rb - st.ra) * go;
      const c = polar(r, t);
      const turn = (t - st.ta) * (1 - round); // tidally locked while still a crescent
      const rel = st.relA.map(([x, y], k) => [x * shrink + (st.relB[k][0] - x * shrink) * round, y * shrink + (st.relB[k][1] - y * shrink) * round]);
      M = transform(rel.map(([x, y]) => [x + c[0], y + c[1]]), { origin: c, rotate: turn });
    } else if (i === 6) {
      M = st.morph(win(p, T.surround)); // both arms reach round the cone and close at the lit side
    } else {
      // the inner right crescent sinks into the centre… and the cone punches out of it, last
      if (p < T.pop[0]) M = transform(a, { origin: C, scale: Math.max(0, 1 - win(p, T.sink)) });
      else {
        const g = win(p, T.pop);
        M = transform(st.bR, { origin: C, scale: g + T.popOver * Math.sin(Math.PI * g) });
      }
    }
    return transform(M, { origin: C, scale: z, rotate: phi });
  };
}

// ---- engine-like helpers (used by the extra renders) -------------------------
export const LOGO = logoPaths().map((d) => resampleClosed(flattenPath(d)));
export const engine = (pieces) => pieces.map((p, i) => align(LOGO[i], resampleClosed(p.outline)));

export const make = (opts = {}) => {
  const o = { ...DEFAULTS, ...opts };
  return {
    pieces: () => build(o),
    poses: () => POSES.map(([label, k]) => ({ label, pieces: build(o, k) })),
    transit: makeTransit(o),
    opts: o,
  };
};

export default make();
