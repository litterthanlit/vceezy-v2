/**
 * BASS: "Subwoofer in 3/4 perspective", refined.
 *
 * A woofer turned three-quarters to the RIGHT (the speaker-with-sound
 * convention), drawn from one small orthographic 3D model so every part shares
 * one speaker axis:
 *   - the rim: a heavy brush ")" (the cone's far inner wall) and a thin "("
 *     (the near edge), pointed tips meeting with equal hairline gaps on the
 *     perspective axis, like the logo's crescent pairs and the cassette shell;
 *   - a solid elliptical dust cap sunk into the cone (one solid inside one
 *     ring, no concentric ridges, so no bullseye);
 *   - a big stacked magnet behind: a solid ferrite can and a back plate that
 *     shows as a pointed lune, each parted from the part in front by a clear
 *     hairline;
 *   - air: spherical pressure fronts. Their silhouettes are true circles
 *     around the speaker axis, so their curvature differs from the rim
 *     ellipse and they read as air leaving the speaker, not more rings.
 *
 * Eight pieces: 3 air fronts (one hidden inside the lip at rest, so the hold
 * loop can run as a conveyor that only ever moves air OUTWARD), 2 lips, cap,
 * ferrite, back plate.
 *
 * Everything is a function of a few numbers, so the runtime drives it
 * parametrically in its point() hook (never by tweening pose outlines):
 *   push    cone excursion (+ = out of the face)
 *   grow    driver scale pulse
 *   recoil  driver shift along its axis (- = kicked back)
 *   phi     air conveyor phase (+1/3 per beat, only ever increases)
 *   airW    air weight multiplier (blast)
 * `build(state)` returns every part for any state; `stateAt(t)` is a preview
 * beat timeline (rest -> inhale -> KICK -> rebound -> rest, phi += 1/3).
 *
 * Porting: the runtime needs the small helpers below (makeView, subtractDisc,
 * cylinder/hull/densify, roundCorners, airFront); morph-kit only supplies
 * brush, CX, CY. The air fronts rotate roles each beat (front k has age
 * frac(k/3 + phi)), so the hold must be computed per frame from the state,
 * never by tweening pose outlines.
 */
import { brush, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

const RAD = Math.PI / 180;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
const frac = (x) => x - Math.floor(x);

// ---- look --------------------------------------------------------------------
export const LOOK = {
  alpha: 50, // turn of the face away from the viewer (deg)
  roll: -3, // screen direction of the speaker axis (0 = right, - = a touch up)
  R: 246, // rim radius (logo units)
  lipHeavy: 74, // brush widths (logo units)
  lipThin: 26,
  rimGap: 11, // tip-to-tip hairline where the two lips meet (logo units)
  rimTrim: [-0.15, -0.95], // per-joint correction (top, bottom) so both gaps measure equal after 128-point resampling
  tip: 1, // swell power of the lips (1 = clean pointed tips that survive 128-point resampling)
  cap: { r: 0.25, z: -0.15 }, // radius and depth (rim units): ~17% smaller than before, seated nearer the cone's optical centre
  ferrite: { r: 0.62, z0: -0.4, z1: -1.0 }, // the big ferrite can (cut by the rim)
  plate: { r: 0.62, z0: -1.04, z1: -1.22 }, // back plate of the stack (cut by the ferrite)
  magGap: 13, // hairline between rim / ferrite / plate (logo units)
  air: {
    rho0: 0.31, // conveyor radius at birth (rim units, around the source) ...
    rho1: 1.86, // ... and where a front dies at the edge
    zs: 0.5, // source point on the axis, in front of the face
    span: [74, 50, 26, 8], // half-span (deg) at age 0, 1/3, 2/3, 1
    lipSpan: 52, // half-span of the hidden front inside the lip (speaker deg)
    w: [30, 56, 28, 0], // width at age 0, 1/3, 2/3, 0.9 (gone before the edge)
  },
  corner: 16, // rounding of the ferrite can's cut corners (logo units)
};

// ---- geometry helpers ----------------------------------------------------------
/** Swell with pointed tips; peak at s = peak. */
const swellAt = (max, peak = 0.5, power = 0.6) => (s) => {
  const u = s < peak ? (0.5 * s) / peak : 0.5 + (0.5 * (s - peak)) / (1 - peak);
  return max * Math.sin(Math.PI * clamp01(u)) ** power;
};

/** Orthographic view: speaker axis +z turned `alpha` toward screen-right, then rolled. */
export function makeView({ alpha, roll, scale, centre }) {
  const ca = Math.cos(alpha * RAD);
  const sa = Math.sin(alpha * RAD);
  const cr = Math.cos(roll * RAD);
  const sr = Math.sin(roll * RAD);
  const P = ([x, y, z]) => {
    const X = x * ca + z * sa;
    const Y = y;
    return [centre[0] + scale * (X * cr - Y * sr), centre[1] + scale * (X * sr + Y * cr)];
  };
  const ring = (r, z, a0, a1, steps = 200) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = (a0 + ((a1 - a0) * i) / steps) * RAD;
      return P([r * Math.cos(t), r * Math.sin(t), z]);
    });
  /** Screen point -> (x, y) on the speaker plane at depth z. */
  const unproject = ([qx, qy], z) => {
    const o = P([0, 0, z]);
    const ex = P([1, 0, z]);
    const ey = P([0, 1, z]);
    const a = [ex[0] - o[0], ex[1] - o[1]];
    const b = [ey[0] - o[0], ey[1] - o[1]];
    const d = [qx - o[0], qy - o[1]];
    const det = a[0] * b[1] - a[1] * b[0];
    return [(d[0] * b[1] - d[1] * b[0]) / det, (a[0] * d[1] - a[1] * d[0]) / det];
  };
  return { P, ring, unproject, ca, sa, roll, scale, centre };
}

function hull(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (const p of pts.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** Insert points so no edge is longer than `step`. */
function densify(poly, step = 4) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

/**
 * Outline minus the projected disc of radius rc on the plane at depth z: runs
 * of the outline inside the disc are replaced by the disc's own edge, so the
 * cut follows the part in front exactly.
 */
function subtractDisc(poly, rc, z, v) {
  const plane = (q) => v.unproject(q, z);
  const inside = (q) => Math.hypot(...plane(q)) < rc;
  const cross = (a, b) => {
    let lo = 0;
    let hi = 1;
    const ia = inside(a);
    for (let k = 0; k < 30; k++) {
      const m = (lo + hi) / 2;
      const q = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
      if (inside(q) === ia) lo = m;
      else hi = m;
    }
    return [a[0] + (b[0] - a[0]) * hi, a[1] + (b[1] - a[1]) * hi];
  };
  const ang = (q) => Math.atan2(plane(q)[1], plane(q)[0]);
  const n = poly.length;
  const start = poly.findIndex((q) => !inside(q));
  if (start < 0) return poly;
  const out = [];
  let entry = null;
  for (let k = 0; k < n; k++) {
    const a = poly[(start + k) % n];
    const b = poly[(start + k + 1) % n];
    const ia = inside(a);
    const ib = inside(b);
    if (!ia) out.push(a);
    if (!ia && ib) entry = cross(a, b);
    if (ia && !ib && entry) {
      const exit = cross(a, b);
      const t0 = ang(entry);
      let d = ang(exit) - t0;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      for (let j = 0; j <= 60; j++) {
        const t = t0 + (d * j) / 60;
        out.push(v.P([rc * Math.cos(t), rc * Math.sin(t), z]));
      }
      entry = null;
    }
  }
  return out;
}

/** Resample a closed outline evenly (step ~ `step`) and box-blur it to round sharp corners (radius ~ r). */
function roundCorners(poly, r, step = 2.5) {
  const loop = [...poly, poly[0]];
  const cum = [0];
  for (let i = 1; i < loop.length; i++) cum.push(cum[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]));
  const total = cum[cum.length - 1];
  const n = Math.max(16, Math.round(total / step));
  const even = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const t = (k / n) * total;
    while (cum[j] < t) j++;
    const u = (t - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
    even.push([lerp(loop[j - 1][0], loop[j][0], u), lerp(loop[j - 1][1], loop[j][1], u)]);
  }
  const h = Math.max(1, Math.round(r / step));
  return even.map((_, k) => {
    let x = 0;
    let y = 0;
    for (let d = -h; d <= h; d++) {
      const q = even[(k + d + n) % n];
      x += q[0];
      y += q[1];
    }
    return [x / (2 * h + 1), y / (2 * h + 1)];
  });
}

/** Silhouette of a cylinder of radius r between depths z0 and z1. */
const cylinder = (v, r, z0, z1) => densify(hull([...v.ring(r, z0, 0, 360, 180), ...v.ring(r, z1, 0, 360, 180)]));

// ---- air ---------------------------------------------------------------------------
/** Piecewise-linear lookup through values at ages 0, 1/3, 2/3, 1. */
const at4 = (vals, a) => {
  const x = clamp01(a) * 3;
  const i = Math.min(2, Math.floor(x));
  return lerp(vals[i], vals[i + 1], x - i);
};

/**
 * One pressure front at conveyor age a (0 = hidden inside the heavy lip,
 * 1/3 and 2/3 = the two visible fronts at rest, 1 = thinned to nothing at the
 * edge). It peels off the lip and becomes a circle about the speaker axis.
 */
function airFront(a, v, vAir, o, airW = 1) {
  const A = o.air;
  const S = vAir.P([0, 0, A.zs]);
  const rho = lerp(A.rho0, A.rho1, a) * vAir.scale;
  const span = at4(A.span, a) * RAD;
  const b = smooth(a * 3.4); // 0 on the lip -> 1 once clear of it
  const n = 120;
  const centre = Array.from({ length: n + 1 }, (_, i) => {
    const t = -1 + (2 * i) / n;
    const th = t * A.lipSpan * RAD;
    const lip = v.P([Math.cos(th), Math.sin(th), 0]);
    const psi = vAir.roll * RAD + t * span;
    const circ = [S[0] + rho * Math.cos(psi), S[1] + rho * Math.sin(psi)];
    return [lerp(lip[0], circ[0], b), lerp(lip[1], circ[1], b)];
  });
  const w = at4(A.w, a / 0.9) * (a > 0.02 ? airW : 1);
  return brush(centre, swellAt(Math.max(w, 0.01), 0.5, 0.9));
}

// ---- the woofer -------------------------------------------------------------------
/**
 * Build all parts for a state. `centre` is the rim centre at rest.
 */
export function build(state = {}, centre = [CX, CY], look = LOOK) {
  const o = look;
  const { push = 0, grow = 1, recoil = 0, phi = 0, airW = 1, alpha = o.alpha, roll = o.roll } = state;
  const vAir = makeView({ alpha, roll, scale: o.R, centre });
  // the driver: scaled about, and recoiling along, its own axis
  const axis = [Math.cos(roll * RAD) * Math.sin(alpha * RAD), Math.sin(roll * RAD) * Math.sin(alpha * RAD)];
  const dc = [centre[0] + axis[0] * recoil * o.R, centre[1] + axis[1] * recoil * o.R];
  const v = makeView({ alpha, roll, scale: o.R * grow, centre: dc });
  const s = v.scale;

  // Rim: heavy ")" on the facing side, thin "(" on the near edge. The tips
  // meet at the silhouette points (speaker 90 deg / 270 deg) with equal gaps.
  const pinch = o.rimGap / 2 / (s * v.ca) / RAD;
  const [pt, pb] = [pinch + o.rimTrim[0], pinch + o.rimTrim[1]];
  const kick = Math.max(push, 0);
  const lipHeavy = brush(v.ring(1, 0, -90 + pt, 90 - pb, 240), swellAt(o.lipHeavy * (1 + kick * 0.28), 0.5, o.tip));
  const lipThin = brush(v.ring(1, 0, 90 + pb, 270 - pt, 240), swellAt(o.lipThin, 0.5, o.tip));

  // Dust cap: a clean ellipse (a circle on the cone's axis, sunk behind the
  // rim plane). It rides the cone's excursion: out along the axis on a kick.
  const zc = o.cap.z + push * 0.36;
  const rc = o.cap.r * (1 + kick * 0.14 + Math.min(push, 0) * 0.2);
  const cap = v.ring(rc, zc, 0, 360, 240).slice(0, -1);

  // Magnet stack behind the cone: ferrite can, then the back plate, each
  // cut back by a hairline from the part in front of it.
  const g = o.magGap / (s * v.ca);
  const rimCut = 1 + (o.lipThin / 2) / (s * v.ca) + g;
  const fer = roundCorners(subtractDisc(cylinder(v, o.ferrite.r, o.ferrite.z0, o.ferrite.z1), rimCut, 0, v), o.corner);
  const plate = subtractDisc(subtractDisc(cylinder(v, o.plate.r, o.plate.z0, o.plate.z1), o.ferrite.r + g, o.ferrite.z1, v), rimCut, 0, v);

  // Air conveyor: three fronts a third of a cycle apart. Front k has age
  // frac(k/3 + phi); phi only ever increases, so air only ever moves out.
  const air = [0, 1, 2].map((k) => airFront(frac(k / 3 + phi + 1e-9), v, vAir, o, airW));

  return { air0: air[0], air1: air[1], air2: air[2], lipHeavy, lipThin, cap, fer, plate };
}

/**
 * Logo order [L0, R0, L1, R1, L2, R2, L3, R3]. The left logo waves fold into
 * the driver (outermost = back plate, then ferrite, near lip, cap); the right
 * waves stay on the right as the heavy lip and the air. Nothing crosses the
 * middle.
 */
export const ORDER = ["plate", "air2", "fer", "air1", "lipThin", "lipHeavy", "cap", "air0"];

/** Rim centre for the rest pose: vertically box-centred on the logo centre; horizontally halfway between box and ink centre. */
export const placeFor = (look = LOOK) => {
  const rest = build({}, [0, 0], look);
  const all = Object.values(rest).flat();
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  // ink centroid (the lopsided outline is centred halfway between box and weight)
  let A = 0;
  let mx = 0;
  for (const pc of Object.values(rest)) {
    let a = 0;
    let m = 0;
    for (let k = 0; k < pc.length; k++) {
      const [x0, y0] = pc[k];
      const [x1, y1] = pc[(k + 1) % pc.length];
      const c = x0 * y1 - x1 * y0;
      a += c / 2;
      m += ((x0 + x1) * c) / 6;
    }
    A += Math.abs(a);
    mx += Math.sign(a) * m;
  }
  const boxX = (Math.min(...xs) + Math.max(...xs)) / 2;
  return [CX - (boxX + mx / A) / 2, CY - (Math.min(...ys) + Math.max(...ys)) / 2];
};
export const placement = placeFor(LOOK);

export function pieces(state = {}) {
  const parts = build(state, placement);
  return ORDER.map((k) => ({ outline: parts[k], origin: placement, meta: { role: k } }));
}

// ---- hold motion ------------------------------------------------------------------
// One beat. phi advances a third per beat (one conveyor slot): a new front is
// born at the lip on the inhale, blasted out on the kick, and the outermost
// thins to nothing at the edge. Air never moves back toward the cone.
export const POSES = {
  rest: {},
  // anticipation: cone sucked deep, driver draws in, a new front swells out of the lip
  inhale: { push: -0.3, grow: 0.965, recoil: 0.04, phi: 0.065 },
  // the hit: cap punches out along the axis, surround stretches, driver swells and kicks back, air blasted out fat
  kick: { push: 0.8, grow: 1.06, recoil: -0.12, phi: 0.26, airW: 1.35 },
  // follow-through: cone overshoots inward, the fronts keep flying out and thin
  rebound: { push: -0.1, grow: 0.99, recoil: 0.02, phi: 0.3, airW: 0.9 },
};

/** Beat timeline for previews: t in beats (0..n), keyframes eased. */
const KEYS = [
  [0, POSES.rest],
  [0.2, POSES.inhale],
  [0.3, POSES.kick],
  [0.5, POSES.rebound],
  [1, { phi: 1 / 3 }],
];
export function stateAt(t) {
  const beat = Math.floor(t);
  const u = t - beat;
  let i = 0;
  while (i < KEYS.length - 2 && u >= KEYS[i + 1][0]) i++;
  const [t0, s0] = KEYS[i];
  const [t1, s1] = KEYS[i + 1];
  const e = smooth((u - t0) / (t1 - t0));
  const get = (s, k, d) => (s[k] === undefined ? d : s[k]);
  const out = {};
  for (const [k, d] of [["push", 0], ["grow", 1], ["recoil", 0], ["phi", 0], ["airW", 1]]) out[k] = lerp(get(s0, k, d), get(s1, k, d), e);
  out.phi += beat / 3;
  return out;
}

// ---- transit: the logo turns three-quarters in space ----------------------------------
// The flat logo is a stack of layers on the speaker axis: air in front, rim,
// cap, magnet behind. Each piece is interpolated FLAT in speaker space (logo
// crescent -> its part un-projected onto its own depth plane) while the view
// itself turns face-on -> 3/4. So the whole thing truly rotates in 3D: depth
// parallax pulls the air out in front and drops the magnet in behind.
//  - The turn starts at p = 0 (no dead zone; p maps ~linearly onto the
//    engine spring, no smoothstep on top), is ~60% done by p = 0.25,
//    overshoots to ~59 deg at p = 0.65 and settles at 50 deg with zero slope
//    at p = 1 (so it snaps into 3/4).
//  - Depth separates front to back, ~0.06 apart: air first, magnet last.
//  - The innermost crescent condenses into a small seed and grows into the
//    cap, so it never reads as a half-moon beside a bar ("ID").
//  - p is clamped to [0, 1]: a spring overshoot past 1 holds the shape.
const V1 = makeView({ alpha: LOOK.alpha, roll: LOOK.roll, scale: LOOK.R, centre: placement });
const DEPTH = { air2: 0.95, air1: 0.5, air0: 0, lipHeavy: 0, lipThin: 0, cap: LOOK.cap.z, fer: -0.52, plate: -0.8 };
const DELAY = { air2: 0, air1: 0.05, lipHeavy: 0.1, air0: 0.1, lipThin: 0.15, cap: 0.05, fer: 0.2, plate: 0.26 };
// depth separates strictly front to back (~0.06 apart): air, rim, cap, magnet
const DEPTH_DELAY = { air2: 0, air1: 0.05, air0: 0.1, lipHeavy: 0.1, lipThin: 0.12, cap: 0.18, fer: 0.24, plate: 0.3 };
const WINDOW = 0.7;
/** Turn curve: g(0)=0, g'(0)=1.4, peak ~1.18 at p=0.65, g(1)=1, g'(1)=0. */
const turn = (p) => 1 + (1 - p) ** 2 * (-1 - 0.6 * p + 6.8 * p * p);
const ease = (q) => 0.35 * clamp01(q) + 0.65 * smooth(q);

export function transit(pIn, logoPts, targetPts, i) {
  const p = clamp01(pIn);
  if (p >= 1) return targetPts;
  if (p <= 0) return logoPts;
  const role = ORDER[i];
  const g = turn(p);
  const c = ease(p);
  const v = makeView({
    alpha: LOOK.alpha * g,
    roll: LOOK.roll * g,
    scale: LOOK.R,
    centre: [lerp(CX, placement[0], c), lerp(CY, placement[1], c)],
  });
  const q = (p - DELAY[role]) / WINDOW;
  // shape progress; the cap fills into a dot first, then travels
  const SPEED = { cap: 2.4, fer: 1.35 };
  const w = ease(q * (SPEED[role] ?? 1));
  const dz = ease(((p - DEPTH_DELAY[role]) / WINDOW) * 1.5);
  const z = DEPTH[role];
  const flat = logoPts.map(([x, y], k) => {
    const f1 = V1.unproject(targetPts[k], z);
    return [lerp((x - CX) / LOOK.R, f1[0], w), lerp((y - CY) / LOOK.R, f1[1], w)];
  });
  if (role === "cap") {
    // the crescent closes into a dot while it shrinks, so the in-between
    // half-moon only ever shows small (never an "I D" half-moon beside a bar)
    const m = flat.reduce((a, f) => [a[0] + f[0] / flat.length, a[1] + f[1] / flat.length], [0, 0]);
    const k = 1 - 0.5 * Math.sin(Math.PI * clamp01(w));
    for (const f of flat) {
      f[0] = m[0] + (f[0] - m[0]) * k;
      f[1] = m[1] + (f[1] - m[1]) * k;
    }
  }
  return flat.map(([x, y]) => v.P([x, y, z * dz]));
}

export default {
  pieces: () => pieces(),
  poses: () => [
    { label: "rest", pieces: pieces(POSES.rest) },
    { label: "inhale", pieces: pieces(POSES.inhale) },
    { label: "KICK", pieces: pieces(POSES.kick) },
    { label: "rebound", pieces: pieces(POSES.rebound) },
  ],
  transit,
};
