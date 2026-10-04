/**
 * BASS hybrid: "3/4 subwoofer with a machined frame".
 *
 * The 3/4 woofer (finalist 02) gets the front plate's read (finalist 01): a
 * squircle mounting plate in perspective with four screw lugs. All parts come
 * from one small orthographic 3D model sharing one speaker axis.
 *
 *   frameL  the plate's near half: a heavy "(" crescent = front edge + the
 *           plate's own side wall (its thickness, seen because the plate is
 *           turned), tapering to pointed tips at the top / bottom centre
 *   frameR  the plate's far half: a thin ")" crescent. The two halves meet
 *           tip to tip with hairline gaps, like the logo's crescent pairs.
 *   screwsL two screw heads (top-left + bottom-left) in ONE piece, joined by
 *           a zero-width slit whose corners all land on the engine's
 *           128-point resample grid (so it stays invisible)
 *   screwsR the same on the right
 *   lune    the cone: the visible far wall of the recessed cone, a ")" lune
 *           (opening ellipse minus the cone floor's ellipse)
 *   cap     solid dust cap on the cone floor
 *   airA/B  two spherical pressure fronts (a conveyor: phi only increases)
 *
 * Logo order [L0, R0, L1, R1, L2, R2, L3, R3]:
 *   L0/R0 -> frame halves (the outer pair closes into the plate)
 *   L1    -> left screws (the crescent's two tips become the two screws)
 *   L2    -> right screws
 *   R1/R2 -> air (outer / inner)
 *   L3    -> cap, R3 -> cone lune
 */
import { brush, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

const RAD = Math.PI / 180;
const N = 128;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
const frac = (x) => x - Math.floor(x);
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const lenOf = (pts, closed = false) => {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]);
  if (closed) s += dist(pts[pts.length - 1], pts[0]);
  return s;
};

// ---- look ----------------------------------------------------------------------
export const LOOK = {
  alpha: 50, // turn of the face away from the viewer (deg)
  roll: 0, // screen direction of the speaker axis
  D: Infinity, // camera distance (plate units); Infinity = orthographic
  S: 232, // plate half-size (logo units)
  n: 4.4, // superellipse exponent of the plate (squircle)
  ax: 1, // plate width / height in its own plane
  frame: {
    wL: 20, // front-edge weight on the near side (screen units)
    wR: 22, // weight of the far side
    t: 0.2, // plate thickness (plate units): the side wall seen on the near side
    ext: 52, // each half runs this far past the centre line, tapering under the other (screen units)
    power: 0.8,
    inset: 1.2, // tips sit this far inside the other half
  },
  screw: { d: 0.64, r: 0.11 },
  cone: { R: 0.62, w: 50, tip: 112, power: 1, throw: 0.3, capThrow: 0.12, kickW: 0.2 }, // opening radius, far-wall weight, tip angle
  cap: { r: 0.22, z: -0.17 },
  air: {
    zs: 0, // source on the axis (plate units in front of the face)
    knots: [0, 0.12, 0.25, 0.75, 0.92, 1], // conveyor ages the values below are given at
    rho: [0.55, 1.02, 1.12, 1.55, 1.75, 1.85], // radius (plate units): on the lip -> clear of the plate fast -> out
    span: [50, 38, 34, 28, 18, 10], // half-span (deg)
    w: [24, 36, 40, 34, 12, 0], // weight: thins out fast at the edge
    lipSpan: 46, // half-span of the hidden front inside the lune (face deg)
    rest: 0.25, // age of the inner front at rest (outer = rest + 0.5)
  },
};

const merge = (a, b) => {
  const o = { ...a };
  for (const [k, v] of Object.entries(b ?? {})) o[k] = v && typeof v === "object" && !Array.isArray(v) ? merge(a[k] ?? {}, v) : v;
  return o;
};

// ---- view ------------------------------------------------------------------------
/**
 * View: speaker axis +z turned `alpha` toward screen-right, then rolled.
 * D = camera distance in plate units (Infinity = orthographic). With a finite
 * D the near (left) side of the plate is drawn larger than the far side.
 */
export function makeView({ alpha, roll, scale, centre, D = Infinity }) {
  const ca = Math.cos(alpha * RAD);
  const sa = Math.sin(alpha * RAD);
  const cr = Math.cos(roll * RAD);
  const sr = Math.sin(roll * RAD);
  const persp = (zd) => (Number.isFinite(D) ? D / (D - zd) : 1);
  const P = ([x, y, z]) => {
    const f = persp(-x * sa + z * ca);
    const X = (x * ca + z * sa) * f;
    const Y = y * f;
    return [centre[0] + scale * (X * cr - Y * sr), centre[1] + scale * (X * sr + Y * cr)];
  };
  const ring = (r, z, a0, a1, steps = 200, c = [0, 0]) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = (a0 + ((a1 - a0) * i) / steps) * RAD;
      return P([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), z]);
    });
  /** Screen point -> (x, y) on the speaker plane at depth z. */
  const unproject = ([qx, qy], z) => {
    const dx = (qx - centre[0]) / scale;
    const dy = (qy - centre[1]) / scale;
    const u = dx * cr + dy * sr;
    const w = -dx * sr + dy * cr;
    let x;
    if (Number.isFinite(D)) x = (D * z * sa + u * z * ca - u * D) / (u * sa - D * ca);
    else x = (u - z * sa) / ca;
    const f = persp(-x * sa + z * ca);
    return [x, w / f];
  };
  return { P, ring, unproject, ca, sa, roll, scale, centre, D };
}

// ---- geometry helpers --------------------------------------------------------------
const swellAt = (max, peak = 0.5, power = 0.6) => (s) => {
  const u = s < peak ? (0.5 * s) / peak : 0.5 + (0.5 * (s - peak)) / (1 - peak);
  return max * Math.sin(Math.PI * clamp01(u)) ** power;
};

/** Squircle point at face angle th (deg). */
const se = (th, n) => {
  const c = Math.cos(th * RAD);
  const s = Math.sin(th * RAD);
  return [Math.sign(c) * Math.abs(c) ** (2 / n), Math.sign(s) * Math.abs(s) ** (2 / n)];
};

/**
 * Outline minus the projected disc of radius rc at depth z (runs of the
 * outline inside the disc are replaced by the disc's own edge).
 */
function subtractDisc(poly, rc, z, v, c = [0, 0]) {
  const plane = (q) => {
    const f = v.unproject(q, z);
    return [f[0] - c[0], f[1] - c[1]];
  };
  const inside = (q) => Math.hypot(...plane(q)) < rc;
  const cross = (a, b) => {
    let lo = 0;
    let hi = 1;
    const ia = inside(a);
    for (let k = 0; k < 40; k++) {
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
      for (let j = 0; j <= 80; j++) {
        const t = t0 + (d * j) / 80;
        out.push(v.P([c[0] + rc * Math.cos(t), c[1] + rc * Math.sin(t), z]));
      }
      entry = null;
    }
  }
  return out;
}

/** Inside test for a convex polygon (either winding). */
function insideConvex(poly, q) {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const c = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
    if (Math.abs(c) < 1e-12) continue;
    if (sign === 0) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return true;
}

/** Outline minus a convex polygon `cut` (runs inside the cut are replaced by the cut's own edge). */
function subtractConvex(poly, cut) {
  const inside = (q) => insideConvex(cut, q);
  const cross = (a, b) => {
    let lo = 0;
    let hi = 1;
    const ia = inside(a);
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      const q = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
      if (inside(q) === ia) lo = m;
      else hi = m;
    }
    return [a[0] + (b[0] - a[0]) * hi, a[1] + (b[1] - a[1]) * hi];
  };
  // nearest index on the cut boundary
  const nearest = (q) => {
    let best = 0;
    let bd = Infinity;
    cut.forEach((c, i) => {
      const d = (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  };
  const n = poly.length;
  const start = poly.findIndex((q) => !inside(q));
  if (start < 0) return [];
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
      out.push(entry);
      // walk the cut boundary from entry to exit the short way round
      const i0 = nearest(entry);
      const i1 = nearest(exit);
      const m = cut.length;
      const fwd = (i1 - i0 + m) % m;
      const dir = fwd <= m / 2 ? 1 : -1;
      const steps = dir > 0 ? fwd : m - fwd;
      for (let j = 1; j < steps; j++) out.push(cut[(i0 + dir * j + m) % m]);
      out.push(exit);
      entry = null;
    }
  }
  return out;
}

/** Convex hull (monotone chain). */
function hull(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const crs = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && crs(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (const p of pts.reverse()) {
    while (upper.length >= 2 && crs(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function densify(poly, step = 3) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const k = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let j = 0; j < k; j++) out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  }
  return out;
}

/**
 * The plate's side wall as its own crescent: the silhouette of the plate
 * (front face + back face) minus the front face grown by a hairline, so a
 * white hairline parts the wall from the rim.
 */
function sideWall(v, o) {
  const f = o.frame;
  const M = 720;
  const face = Array.from({ length: M }, (_, k) => {
    const [x, y] = se((360 * k) / M, o.n);
    return [x * o.ax, y];
  });
  const front = face.map(([x, y]) => v.P([x, y, 0]));
  const back = face.map(([x, y]) => v.P([x, y, -f.t]));
  const H = densify(hull([...front, ...back]), 2);
  // front grown outward by the hairline
  const C = v.P([0, 0, 0]);
  const grown = front.map((p, i) => {
    const a = front[(i - 1 + M) % M];
    const b = front[(i + 1) % M];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nx = -(b[1] - a[1]) / len;
    let ny = (b[0] - a[0]) / len;
    if (nx * (p[0] - C[0]) + ny * (p[1] - C[1]) < 0) {
      nx = -nx;
      ny = -ny;
    }
    return [p[0] + nx * f.wallGap, p[1] + ny * f.wallGap];
  });
  return subtractConvex(H, grown);
}

const at4 = (vals, a, knots = [0, 0.25, 0.75, 1]) => {
  const x = clamp01(a);
  let i = 0;
  while (i < knots.length - 2 && x > knots[i + 1]) i++;
  return lerp(vals[i], vals[i + 1], (x - knots[i]) / (knots[i + 1] - knots[i]));
};

// ---- the plate ------------------------------------------------------------------------
/**
 * One plate half. side -1 = near (left), +1 = far (right). The two halves
 * make one seamless machined ring: each runs `ext` (screen units) past the
 * top / bottom centre line and tapers to a point UNDER the other half, so the
 * ring shows no joint. Weight is a function of position (heavier toward the
 * near side), shared by both halves, so they agree where they overlap.
 * The near half's outer edge is the plate's silhouette including its side
 * wall (the thickness, visible because the plate is turned).
 */
function plateHalf(v, o, side) {
  const f = o.frame;
  const M = 3600;
  // full squircle, theta from the top centre clockwise on screen
  const th = Array.from({ length: M + 1 }, (_, k) => -90 + (360 * k) / M);
  const face = th.map((t) => {
    const [x, y] = se(t, o.n);
    return [x * o.ax, y];
  });
  const scr = face.map(([x, y]) => v.P([x, y, 0]));
  // arc length along the screen outline
  const cum = [0];
  for (let k = 1; k <= M; k++) cum.push(cum[k - 1] + dist(scr[k - 1], scr[k]));
  const total = cum[M];
  const top = 0; // top centre at k = 0 (and M)
  const bot = M / 2; // bottom centre
  // index range of this half, extended by ext past each centre line
  const sTop = side > 0 ? -f.ext : f.ext; // signed arc offset at the top end
  const kAt = (s) => {
    // s in [-total, 2 total): arc position -> fractional index (wraps)
    const ss = ((s % total) + total) % total;
    let lo = 0;
    let hi = M;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (cum[m] <= ss) lo = m;
      else hi = m;
    }
    return lo + (ss - cum[lo]) / (cum[lo + 1] - cum[lo] || 1);
  };
  const half = cum[bot];
  // right half: from top - ext to bottom + ext (increasing s); left: bottom - ext to top + ext
  const s0 = side > 0 ? -f.ext : half - f.ext;
  const s1 = side > 0 ? half + f.ext : total + f.ext;
  const steps = 420;
  const lerpPt = (arr, kf) => {
    const k = Math.floor(kf) % M;
    const u = kf - Math.floor(kf);
    const a = arr[k];
    const b = arr[(k + 1) % (M + 1)];
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  };
  const C = v.P([0, 0, 0]);
  const outer = [];
  const inner = [];
  const samples = Array.from({ length: steps + 1 }, (_, i) => s0 + ((s1 - s0) * i) / steps);
  const pts = samples.map((s) => lerpPt(scr, kAt(s)));
  const fpts = samples.map((s) => lerpPt(face, kAt(s)));
  pts.forEach((p, i) => {
    const a = pts[Math.max(i - 1, 0)];
    const b = pts[Math.min(i + 1, steps)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nx = -(b[1] - a[1]) / len;
    let ny = (b[0] - a[0]) / len;
    if (nx * (C[0] - p[0]) + ny * (C[1] - p[1]) < 0) {
      nx = -nx;
      ny = -ny;
    }
    const [fx, fy] = fpts[i];
    // weight: shared function of position, heavier on the near side
    const w = lerp(f.wR, f.wL, (1 - fx / o.ax) / 2);
    // taper only in the overlap beyond each centre line
    const dEnd = Math.min(samples[i] - s0, s1 - samples[i]);
    const u = clamp01(dEnd / f.ext);
    const taper = Math.sin((Math.PI / 2) * u) ** f.power;
    const ins = f.inset * (1 - u); // tips sit a hair inside the other half (no coincident edges)
    let q = [p[0] - nx * -ins, p[1] - ny * -ins];
    if (side < 0 && o.frame.merged) {
      // side wall: the back face's silhouette, ramped in along the flat top/bottom edge
      const beta = smooth(-fx / (0.45 * o.ax));
      const bk = v.P([fx, fy, -f.t]);
      q = [lerp(q[0], bk[0], beta), lerp(q[1], bk[1], beta)];
    }
    outer.push(q);
    inner.push([p[0] + nx * (w * taper + ins), p[1] + ny * (w * taper + ins)]);
  });
  return [...outer, ...inner.reverse().slice(1, -1)];
}

/** Screw head i at face corner (sx, sy). Returns ellipse param + centre on screen. */
function screwHead(v, o, sx, sy) {
  const c = [sx * o.screw.d * (o.screw.dx ?? o.ax), sy * o.screw.d];
  const at = (phi) => v.P([c[0] + o.screw.r * Math.cos(phi), c[1] + o.screw.r * Math.sin(phi), 0]);
  return { c, at, centre: v.P([c[0], c[1], 0]) };
}

/**
 * Two screw heads (one above the other) in one outline, joined by a vertical
 * zero-width slit:  D1 -> head 1 loop -> D1 -> slit -> D2 -> head 2 loop -> D2 -> slit back.
 * Every point where the outline touches white at a corner (the slit roots D1,
 * D2) lands exactly on the engine's 128-point resample grid, so after
 * resampling the slit's two passes coincide sample for sample (zero width)
 * and no chord cuts into a head. The grid spacing is the head perimeter / c;
 * the slit is made exactly b spacings long by sliding both roots a little
 * round their heads (delta). Needs equal-size heads (orthographic view).
 */
function screwPair(v, o, h1, h2, fixed = null) {
  const loopAt = (h, p0, m = 720) => Array.from({ length: m + 1 }, (_, i) => h.at(p0 + (2 * Math.PI * i) / m));
  const roots = (delta) => [h1.at(Math.PI / 2 + delta), h2.at(-Math.PI / 2 - delta)];
  const slitLen = (delta) => dist(...roots(delta));
  const L = lenOf(loopAt(h1, Math.PI / 2));
  const Lmin = slitLen(0);
  const Lmax = slitLen(Math.PI / 2 - 0.05);
  let b;
  let c;
  if (fixed) ({ b, c } = fixed);
  else {
    // finest grid such that the slit can be made exactly b spacings long; keep slack for poses
    for (c = 63; c > 8; c--) {
      b = N / 2 - c;
      const sp = L / c;
      if (b * sp >= Lmin + 0.25 * sp && b * sp <= Lmax - 0.5 * (Lmax - Lmin)) break;
    }
  }
  const sp = L / c;
  const target = b * sp;
  if (target < Lmin || target > Lmax) throw new Error(`screw pair: slit ${target.toFixed(1)} outside [${Lmin.toFixed(1)}, ${Lmax.toFixed(1)}]`);
  let lo = 0;
  let hi = Math.PI / 2 - 0.05;
  for (let k = 0; k < 60; k++) {
    const m = (lo + hi) / 2;
    if (slitLen(m) < target) lo = m;
    else hi = m;
  }
  const delta = (lo + hi) / 2;
  const [D1, D2] = roots(delta);
  screwPair.last = { b, c };
  const line = (a, z, k) => Array.from({ length: k }, (_, i) => [a[0] + ((z[0] - a[0]) * (i + 1)) / k, a[1] + ((z[1] - a[1]) * (i + 1)) / k]);
  // head 2's root sits at angle -(pi/2 + delta); run both loops the same way round
  return [
    D1,
    ...loopAt(h1, Math.PI / 2 + delta).slice(1, -1),
    D1,
    ...line(D1, D2, b * 4).slice(0, -1),
    D2,
    ...loopAt(h2, -Math.PI / 2 - delta).slice(1, -1),
    D2,
    ...line(D2, D1, b * 4).slice(0, -1),
  ];
}

// ---- the cone ---------------------------------------------------------------------------
/**
 * The cone's visible far wall as a lune (outer edge = the opening ellipse,
 * inner edge inset by a weight greatest at the far side, falling to pointed
 * tips at +-tip face deg) PLUS the dust cap, in ONE outline:
 *   J -> lune loop -> J -> slit -> D -> cap loop -> D -> slit back
 * J = middle of the lune's inner edge, D = a point on the cap. As with the
 * screws, J and D land exactly on the 128-point resample grid: the grid
 * spacing is the lune length / m, the cap radius is solved so its perimeter
 * is exactly c spacings (so the cap scales with the cone), and D slides round
 * the cap until the slit is exactly b spacings.
 * Excursion: the cone rides its axis (z), out and swelling on a kick, sucked
 * in on an inhale (where the far wall also fattens).
 */
function coneUnit(v, o, push = 0, fixed = null) {
  const k = o.cone;
  const zl = push * k.throw;
  const W = k.w * (1 + Math.abs(push) * (push > 0 ? k.kickW : 0.35));
  const R = k.R * (1 + push * (push > 0 ? 0.1 : 0.06));
  const steps = 240;
  const c0 = Math.cos(k.tip * RAD);
  const C = v.P([0, 0, zl]);
  const ring = Array.from({ length: steps + 1 }, (_, i) => -k.tip + (2 * k.tip * i) / steps);
  const pts = ring.map((th) => v.P([R * Math.cos(th * RAD), R * Math.sin(th * RAD), zl]));
  const outer = [];
  const inner = [];
  pts.forEach((p, i) => {
    const th = ring[i];
    const a = pts[Math.max(i - 1, 0)];
    const b = pts[Math.min(i + 1, steps)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nx = -(b[1] - a[1]) / len;
    let ny = (b[0] - a[0]) / len;
    if (nx * (C[0] - p[0]) + ny * (C[1] - p[1]) < 0) {
      nx = -nx;
      ny = -ny;
    }
    const f = Math.max(0, (Math.cos(th * RAD) - c0) / (1 - c0)) ** k.power;
    outer.push(p);
    inner.push([p[0] + nx * W * f, p[1] + ny * W * f]);
  });
  // lune loop starting at J (inner edge, theta = 0), running J -> lower inner -> lower tip -> outer -> upper tip -> upper inner -> J
  const mid = steps / 2;
  const J = inner[mid];
  const luneLoop = [...inner.slice(0, mid + 1).reverse(), ...outer.slice(1, -1), ...inner.slice(mid).reverse()];
  // luneLoop: J ... inner[0] (tip) ... outer ... inner[steps] (tip) ... J  -- check the ends
  const Ll = lenOf(luneLoop);
  // the cap: a disc on the cone floor, sunk at rest, punched out along the axis on a kick
  const zc = o.cap.z + push * k.capThrow + zl;
  const unitCap = v.ring(1, zc, 0, 360, 720);
  const Lunit = lenOf(unitCap) / v.scale; // cap perimeter per unit radius (plate units)
  const capCentre = v.P([0, 0, zc]);
  let m;
  let c;
  let b;
  const rough = (rc) => {
    const sp = (Ll + rc * Lunit * v.scale + 60) / N;
    return sp;
  };
  if (fixed) ({ m, c, b } = fixed);
  else {
    const sp0 = rough(o.cap.r);
    c = Math.round((o.cap.r * Lunit * v.scale) / sp0);
    for (let it = 0; it < 8; it++) {
      // gap from J to the cap edge sets b
      const sp = Ll / (N - c - 2 * (b ?? 3));
      const rc = (c * sp) / (Lunit * v.scale);
      const rx = rc * v.scale * v.ca;
      const gap = dist(J, capCentre) - rx;
      // headroom: at rest D sits partway round the cap, so poses can stretch or shrink the slit
      b = Math.max(1, Math.ceil((gap + 0.8 * rx) / sp));
    }
    m = N - c - 2 * b;
  }
  const sp = Ll / m;
  const rc = (c * sp) / (Lunit * v.scale);
  const capAt = (phi) => v.P([rc * Math.cos(phi), rc * Math.sin(phi), zc]);
  // D: slide round the cap (upper side, from its nearest point) until |J D| = b sp
  const want = b * sp;
  const dJ = (phi) => dist(J, capAt(phi));
  let lo = 0;
  let hi = Math.PI;
  if (dJ(lo) > want || dJ(hi) < want) throw new Error(`cone: slit ${want.toFixed(1)} not reachable [${dJ(lo).toFixed(1)}, ${dJ(hi).toFixed(1)}]`);
  for (let it = 0; it < 60; it++) {
    const mm = (lo + hi) / 2;
    if (dJ(mm) < want) lo = mm;
    else hi = mm;
  }
  const phiD = -(lo + hi) / 2; // negative = upper side on screen
  const D = capAt(phiD);
  const capLoop = Array.from({ length: 721 }, (_, i) => capAt(phiD + (2 * Math.PI * i) / 720));
  const line = (a, z, kk) => Array.from({ length: kk }, (_, i) => [a[0] + ((z[0] - a[0]) * (i + 1)) / kk, a[1] + ((z[1] - a[1]) * (i + 1)) / kk]);
  coneUnit.last = { m, c, b };
  const outline = [
    ...luneLoop.slice(0, -1),
    J,
    ...line(J, D, b * 4).slice(0, -1),
    D,
    ...capLoop.slice(1, -1),
    D,
    ...line(D, J, b * 4).slice(0, -1),
  ];
  return { outline, cap: { centre: capCentre, rx: rc * v.scale * v.ca, ry: rc * v.scale }, J, D, inner, mid };
}

// ---- air ---------------------------------------------------------------------------------
/** Pressure front at conveyor age a: 0 = hidden inside the lune, 1 = thinned out at the edge. */
function airFront(a, v, vAir, o, airW = 1) {
  const A = o.air;
  const S = vAir.P([0, 0, A.zs]);
  const rho = at4(A.rho, a, A.knots) * vAir.scale;
  const span = at4(A.span, a, A.knots) * RAD;
  const b = smooth(a / 0.12); // 0 on the lip -> 1 once clear of it
  const n = 120;
  const R = o.cone.R;
  const centre = Array.from({ length: n + 1 }, (_, i) => {
    const t = -1 + (2 * i) / n;
    const th = t * A.lipSpan * RAD;
    const lip = v.P([R * Math.cos(th) * 0.97, R * Math.sin(th) * 0.97, 0]);
    const psi = vAir.roll * RAD + t * span;
    const circ = [S[0] + rho * Math.cos(psi), S[1] + rho * Math.sin(psi)];
    return [lerp(lip[0], circ[0], b), lerp(lip[1], circ[1], b)];
  });
  const w = at4(A.w, a, A.knots) * (a > 0.02 ? airW : 1);
  return brush(centre, swellAt(Math.max(w, 0.01), 0.5, 0.9));
}

// ---- build ---------------------------------------------------------------------------------
export function makeBuild(look) {
  const o = look;
  let counts = null; // screw-pair sample counts, frozen from the first (rest) build
  let coneCounts = null;
  return function build(state = {}, centre = [CX, CY]) {
    const { push = 0, grow = 1, recoil = 0, phi = 0, airW = 1, turn = 0, roll = o.roll } = state;
    const alpha = o.alpha + turn;
    const vAir = makeView({ alpha, roll, scale: o.S, centre, D: o.D });
    const axis = [Math.cos(roll * RAD) * Math.sin(alpha * RAD), Math.sin(roll * RAD) * Math.sin(alpha * RAD)];
    const dc = [centre[0] + axis[0] * recoil * o.S, centre[1] + axis[1] * recoil * o.S];
    const v = makeView({ alpha, roll, scale: o.S * grow, centre: dc, D: o.D });
    const frameL = plateHalf(v, o, -1);
    const wall = sideWall(v, o);
    const frameR = plateHalf(v, o, 1);
    const TL = screwHead(v, o, -1, -1);
    const BL = screwHead(v, o, -1, 1);
    const TR = screwHead(v, o, 1, -1);
    const BR = screwHead(v, o, 1, 1);
    const screwsL = screwPair(v, o, TL, BL, counts?.L);
    const cl = screwPair.last;
    const screwsR = screwPair(v, o, TR, BR, counts?.R);
    const cr = screwPair.last;
    if (!counts) counts = { L: cl, R: cr };
    const cone = coneUnit(v, o, push, coneCounts);
    if (!coneCounts) coneCounts = coneUnit.last;
    const r = o.air.rest;
    const airIn = airFront(frac(r + phi + 1e-9), v, vAir, o, airW);
    const airOut = airFront(frac(r + 0.5 + phi + 1e-9), v, vAir, o, airW);
    return { wall, frameL, frameR, screwsL, screwsR, cone: cone.outline, airIn, airOut, coneMeta: cone };
  };
}

export const ORDER = ["wall", "airOut", "frameL", "airIn", "screwsL", "frameR", "screwsR", "cone"];

/** Rest centre: box-centred vertically; horizontally halfway between box centre and ink centroid. */
function placeFor(build) {
  const { coneMeta, ...rest } = build({}, [0, 0]);
  const all = Object.values(rest).flat();
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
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
}

// ---- hold motion -------------------------------------------------------------------------
export const POSES = {
  rest: {},
  // anticipation: the cone is sucked deep, the driver draws in and turns away a touch
  inhale: { push: -0.6, grow: 0.96, recoil: 0.06, turn: 4, phi: 0.04 },
  // the hit: the whole speaker lunges round at you, cone + cap punch out along the axis,
  // the plate kicks back, both fronts blasted out fat
  kick: { push: 1, grow: 1.07, recoil: -0.12, turn: -7, phi: 0.44, airW: 1.4 },
  // follow-through: overshoot the other way, the fronts keep flying and thin
  rebound: { push: -0.3, grow: 0.985, recoil: 0.03, turn: 2.5, phi: 0.47, airW: 0.95 },
};
const KEYS = [
  [0, POSES.rest],
  [0.2, POSES.inhale],
  [0.3, POSES.kick],
  [0.5, POSES.rebound],
  [1, { phi: 0.5 }],
];
export function stateAtFor(t) {
  const beat = Math.floor(t);
  const u = t - beat;
  let i = 0;
  while (i < KEYS.length - 2 && u >= KEYS[i + 1][0]) i++;
  const [t0, s0] = KEYS[i];
  const [t1, s1] = KEYS[i + 1];
  const e = smooth((u - t0) / (t1 - t0));
  const get = (s, k, d) => (s[k] === undefined ? d : s[k]);
  const out = {};
  for (const [k, d] of [["push", 0], ["grow", 1], ["recoil", 0], ["turn", 0], ["phi", 0], ["airW", 1]]) out[k] = lerp(get(s0, k, d), get(s1, k, d), e);
  out.phi += beat / 2;
  return out;
}

// ---- transit: the flat logo turns three-quarters in space -----------------------------------
const turn = (p) => 1 + (1 - p) ** 2 * (-1 - 0.6 * p + 6.8 * p * p);
const ease = (q) => 0.35 * clamp01(q) + 0.65 * smooth(q);

export function make(overrides = {}) {
  const o = merge(LOOK, overrides);
  const build = makeBuild(o);
  const placement = placeFor(build);
  const pieces = (state = {}) => {
    const parts = build(state, placement);
    return ORDER.map((k) => ({ outline: parts[k], origin: placement, meta: { role: k } }));
  };
  const V1 = makeView({ alpha: o.alpha, roll: o.roll, scale: o.S, centre: placement, D: o.D });
  // depth plane each piece is flattened onto while the view turns (front to back)
  const DEPTH = { airOut: 0.9, airIn: 0.45, frameL: 0, frameR: 0, screwsL: 0, screwsR: 0, cone: 0, wall: -o.frame.t * 0.6 };
  const DELAY = { airOut: 0, airIn: 0.04, frameR: 0.07, frameL: 0.07, cone: 0.06, wall: 0.1, screwsL: 0.1, screwsR: 0.1 };
  const DEPTH_DELAY = { airOut: 0, airIn: 0.05, frameR: 0.1, frameL: 0.1, screwsL: 0.1, screwsR: 0.1, cone: 0.12, wall: 0.16 };
  const WINDOW = 0.7;

  // Rest geometry of the slit-joined units, in screen space: heads (ellipses)
  // and slit roots. Used to tell which target samples are head / slit / body.
  const rest = build({}, placement);
  const screwUnit = (sx, role) => {
    const heads = [-1, 1].map((sy) => {
      const c = [sx * o.screw.d * (o.screw.dx ?? o.ax), sy * o.screw.d];
      return { centre: V1.P([c[0], c[1], 0]), rx: o.screw.r * V1.scale * V1.ca, ry: o.screw.r * V1.scale, pop: [0.6, 0.94] };
    });
    const out = rest[role];
    const D1 = out[0];
    const D2 = out.find((q, k) => k > 0 && Math.hypot((q[0] - heads[1].centre[0]) / heads[1].rx, (q[1] - heads[1].centre[1]) / heads[1].ry) <= 1.0001 && dist(q, D1) > 1);
    return { heads, roots: [D1, D2], body: false };
  };
  const cm = rest.coneMeta;
  const UNIT = {
    screwsL: screwUnit(-1, "screwsL"),
    screwsR: screwUnit(1, "screwsR"),
  };
  // cone: arc-length parameter along the lune's inner edge, 0 at J, -1 / +1 at the tips
  const innerCum = [0];
  for (let k = 1; k < cm.inner.length; k++) innerCum.push(innerCum[k - 1] + dist(cm.inner[k - 1], cm.inner[k]));
  const sOfInner = (k) => (k <= cm.mid ? -(innerCum[cm.mid] - innerCum[k]) / innerCum[cm.mid] : (innerCum[k] - innerCum[cm.mid]) / (innerCum[innerCum.length - 1] - innerCum[cm.mid]));
  const innerAt = (sv) => {
    // point on the inner edge at parameter sv in [-1, 1]
    const L0 = innerCum[cm.mid];
    const L1 = innerCum[innerCum.length - 1] - L0;
    const t = sv <= 0 ? L0 * (1 + sv) : L0 + L1 * sv;
    let j = 1;
    while (j < innerCum.length - 1 && innerCum[j] < t) j++;
    const u = (t - innerCum[j - 1]) / (innerCum[j] - innerCum[j - 1] || 1);
    return [lerp(cm.inner[j - 1][0], cm.inner[j][0], u), lerp(cm.inner[j - 1][1], cm.inner[j][1], u)];
  };
  const coneCap = { centre: cm.cap.centre, rx: cm.cap.rx, ry: cm.cap.ry };
  const CONE_POP = [0.52, 0.86];
  const inHead = (q, h) => Math.hypot((q[0] - h.centre[0]) / h.rx, (q[1] - h.centre[1]) / h.ry) <= 1 + 1e-6;
  const onSeg = (q, a, b) => {
    const d = [b[0] - a[0], b[1] - a[1]];
    const L2 = d[0] * d[0] + d[1] * d[1];
    const u = ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1]) / L2;
    const e = Math.abs((q[0] - a[0]) * d[1] - (q[1] - a[1]) * d[0]) / Math.sqrt(L2);
    return { u: clamp01(u), on: e < 1e-3 && u > -1e-6 && u < 1 + 1e-6 };
  };

  const transit = (pIn, logoPts, targetPts, i) => {
    const p = clamp01(pIn);
    if (p >= 1) return targetPts;
    if (p <= 0) return logoPts;
    const role = ORDER[i];
    const g = turn(p);
    const c = ease(p);
    const v = makeView({ alpha: o.alpha * g, roll: o.roll * g, scale: o.S, centre: [lerp(CX, placement[0], c), lerp(CY, placement[1], c)], D: o.D });
    const q = (p - DELAY[role]) / WINDOW;
    // the cone (innermost) forms on its own, faster schedule: complete by p = 0.5, then the cap pops
    const w = role === "cone" ? smooth(p / 0.5) : ease(q);
    const dz = ease(((p - DEPTH_DELAY[role]) / WINDOW) * 1.5);
    const z = DEPTH[role];
    const flat = logoPts.map(([x, y], k) => {
      const f1 = V1.unproject(targetPts[k], z);
      return [lerp((x - CX) / o.S, f1[0], w), lerp((y - CY) / o.S, f1[1], w)];
    });
    const U = UNIT[role];
    if (U) {
      // Heads (screws / dust cap) drain away early: their part of the crescent
      // shrinks to a point while the slit's two passes zip shut onto the line
      // between the slit roots (a zero-width hairline). Late, each head pops
      // in at its final place with a spring overshoot, like a rivet.
      const roles = targetPts.map((t) => {
        const h = U.heads.findIndex((hh) => inHead(t, hh));
        if (h >= 0) return { h };
        const sg = onSeg(t, U.roots[0], U.roots[1]);
        return sg.on ? { slit: sg.u } : { body: true };
      });
      U.heads.forEach((hd, h) => {
        const idx = roles.map((r, k) => (r.h === h ? k : -1)).filter((k) => k >= 0);
        const m = idx.reduce((a, k) => [a[0] + flat[k][0] / idx.length, a[1] + flat[k][1] / idx.length], [0, 0]);
        const gp = smooth((p - hd.pop[0]) / (hd.pop[1] - hd.pop[0]));
        const early = p < hd.pop[0];
        const sz = early ? 1 - smooth(p / 0.26) : gp + 0.28 * Math.sin(Math.PI * gp);
        const cc = early ? m : V1.unproject(hd.centre, z);
        for (const k of idx) flat[k] = [cc[0] + (flat[k][0] - cc[0]) * sz, cc[1] + (flat[k][1] - cc[1]) * sz];
      });
      const near = (t, R) => Math.hypot(t[0] - R[0], t[1] - R[1]) < 1e-3;
      const avg = (R) => {
        const idx = targetPts.map((t, k) => (near(t, R) ? k : -1)).filter((k) => k >= 0);
        return idx.reduce((a, k) => [a[0] + flat[k][0] / idx.length, a[1] + flat[k][1] / idx.length], [0, 0]);
      };
      const A1 = avg(U.roots[0]);
      const A2 = avg(U.roots[1]);
      const shut = clamp01((p - 0.02) / 0.22) ** 1.3;
      roles.forEach((r, k) => {
        if (r.slit === undefined) return;
        flat[k] = [lerp(flat[k][0], lerp(A1[0], A2[0], r.slit), shut), lerp(flat[k][1], lerp(A1[1], A2[1], r.slit), shut)];
      });
    }
    if (role === "cone") {
      // The lune never blobs: while the cone forms, the cap + slit samples ride
      // the lune's inner edge as its middle section (the body's inner samples
      // make room for them), so every frame is a clean lune. That section
      // shrinks to the slit root J, slides invisibly (zero size) to the cap
      // centre, and the dust cap pops out with a spring overshoot.
      const cls = targetPts.map((t) => {
        if (inHead(t, coneCap)) return "run";
        const sg = onSeg(t, cm.J, cm.D);
        if (sg.on && dist(t, cm.J) > 1e-3) return "run";
        return "body";
      });
      const n = targetPts.length;
      const r0 = cls.findIndex((c, k) => c === "run" && cls[(k - 1 + n) % n] === "body");
      const run = [];
      for (let k = r0; cls[k % n] === "run"; k++) run.push(k % n);
      const before = (r0 - 1 + n) % n;
      const after = (run[run.length - 1] + 1) % n;
      const sigma = 0.45 * (1 - smooth(p / 0.5));
      const innerParam = (t) => {
        // parameter of t if it lies on the inner edge polyline (between vertices), else null
        for (let k = 1; k < cm.inner.length; k++) {
          const a = cm.inner[k - 1];
          const b = cm.inner[k];
          const d = [b[0] - a[0], b[1] - a[1]];
          const L2 = d[0] * d[0] + d[1] * d[1] || 1;
          const u = ((t[0] - a[0]) * d[0] + (t[1] - a[1]) * d[1]) / L2;
          if (u < -1e-6 || u > 1 + 1e-6) continue;
          const e = Math.abs((t[0] - a[0]) * d[1] - (t[1] - a[1]) * d[0]) / Math.sqrt(L2);
          if (e < 1e-3) return lerp(sOfInner(k - 1), sOfInner(k), clamp01(u));
        }
        return null;
      };
      const sideBefore = Math.sign(innerParam(targetPts[(before - 1 + n) % n]) ?? 1) || 1;
      const sA = sideBefore * sigma;
      const sB = -sA;
      const virt = new Map();
      // body inner-edge samples step aside toward the tips
      targetPts.forEach((t, k) => {
        if (cls[k] !== "body" || k === before || k === after) return;
        const sv = innerParam(t);
        if (sv === null || Math.abs(sv) < 1e-9) return;
        virt.set(k, innerAt(Math.sign(sv) * (sigma + (1 - sigma) * Math.abs(sv))));
      });
      virt.set(before, innerAt(sA));
      virt.set(after, innerAt(sB));
      const pA = 0.5;
      const wr = w;
      for (const [k, T] of virt) {
        const f1 = V1.unproject(T, z);
        const [x, y] = logoPts[k];
        flat[k] = [lerp((x - CX) / o.S, f1[0], w), lerp((y - CY) / o.S, f1[1], w)];
      }
      if (p < pA) {
        run.forEach((k, j) => {
          const f1 = V1.unproject(innerAt(lerp(sA, sB, (j + 1) / (run.length + 1))), z);
          const [x, y] = logoPts[k];
          flat[k] = [lerp((x - CX) / o.S, f1[0], wr), lerp((y - CY) / o.S, f1[1], wr)];
        });
      } else {
        // J's current flat position (both J samples coincide once sigma = 0)
        const Jf = [(flat[before][0] + flat[after][0]) / 2, (flat[before][1] + flat[after][1]) / 2];
        const Cf = V1.unproject(coneCap.centre, z);
        const X = lerp2(Jf, Cf, smooth((p - pA) / (CONE_POP[0] - pA)));
        const gp = smooth((p - CONE_POP[0]) / (CONE_POP[1] - CONE_POP[0]));
        const sz = p < CONE_POP[0] ? 0 : gp + 0.3 * Math.sin(Math.PI * gp);
        const Df = V1.unproject(cm.D, z);
        const Dcur = [X[0] + (Df[0] - Cf[0]) * sz, X[1] + (Df[1] - Cf[1]) * sz];
        run.forEach((k) => {
          const tf = V1.unproject(targetPts[k], z);
          if (inHead(targetPts[k], coneCap)) flat[k] = [X[0] + (tf[0] - Cf[0]) * sz, X[1] + (tf[1] - Cf[1]) * sz];
          else flat[k] = lerp2(Jf, Dcur, onSeg(targetPts[k], cm.J, cm.D).u);
        });
      }
    }
    return flat.map(([x, y]) => v.P([x, y, z * dz]));
  };
  return {
    look: o,
    build,
    placement,
    pieces,
    stateAt: stateAtFor,
    spec: {
      pieces: () => pieces(),
      poses: () => [
        { label: "rest", pieces: pieces(POSES.rest) },
        { label: "inhale", pieces: pieces(POSES.inhale) },
        { label: "KICK", pieces: pieces(POSES.kick) },
        { label: "rebound", pieces: pieces(POSES.rebound) },
      ],
      transit,
    },
  };
}
