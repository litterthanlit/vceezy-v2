/**
 * BASS — "Clef that is a speaker", refined (round-2 hybrid: brush clef +
 * front-plate driver + 3/4 subwoofer).
 *
 * Frozen it is simply the brush bass clef — solid ball, colon — so it says
 * BASS at 640px and at 90px with nothing to misread (no ring, no lune, no eye).
 * The speaker lives in the motion:
 *   - the ball is the cone. On the inhale the dust cap sinks and the cone's
 *     mouth opens as one white ")" (the logo's crescent) facing the dots; on
 *     the kick the cone punches out and the ball swells; it flutters once more
 *     on the rebound.
 *   - the colon is the output port. Both dots stay on screen at all times; the
 *     shockwave is its own pair of pieces, hidden inside the dots at rest as
 *     thin slivers. On the kick a sliver shoots out of each dot along a circle
 *     about the speaker, the two meet tip to tip on the axis as ONE ")", fly
 *     out thinning, break on the axis and snap back into the dots (which swell
 *     as they catch them). An off-beat echo pops a smaller broken ")" at ~0.6
 *     beat, so the glyph is never static for long.
 *
 * Pieces, logo order [L0, R0, L1, R1, L2, R2, L3, R3]:
 *   L0 tail · R0 dotLo · L1 descent · R1 waveLo · L2 top · R2 dotHi · L3 head · R3 waveHi
 *   head = ball + neck, one filleted teardrop (the ball→neck join faired) with a
 *   zero-width keyhole slit to the cone's mouth; it is an equilateral 128-gon,
 *   so the engine's uniform 128-point resample reproduces it exactly and the
 *   closed mouth leaves no specks. The stroke is cut into crescents with
 *   overlapping pointed seams; the tail runs out into a true needle.
 *
 * Hold — parametric only. build(q) is the per-frame map; stateAt(t) drives
 * one 120 bpm beat with every channel continuous across the beat wrap (the
 * coil builds into the kick and is released by it). Channels: sy/tilt/lift/dx
 * (squash about a low pivot + recoil against the shot), cone (− mouth opens,
 * + ball swells), fire (0 hidden … 1 one ")" … >1 flying, thinning), dot (≤ 0
 * drawn in & fat), tail (plucked string).
 *
 * Transit — every in-flight piece is a brush stroke (length, turning, widths)
 * that is a canonical crescent mid-flight (circular, clean pointed swell), so
 * nothing in the air dents, notches or beaks:
 *   1. the right nest "))))" collapses: concentric arcs about the speaker, the
 *      inner pair rising and merging, the outer pair dropping and merging, the
 *      two halves meeting on the axis as one ")" (the hold's fire = 1);
 *   2. the left nest "((((" tightens about the curl's hollow in order, then
 *      swings round like a vortex: the second arc sweeps over the top into the
 *      down-stroke, the inner arc turns up into the top, the outer arc scoops
 *      under into the tail, and the logo's heart condenses to a seed and
 *      blooms into the ball; the strokes lock together in one shared window;
 *   3. the shockwave breaks and condenses into the colon (the hold's fire run
 *      backwards, landing on the same fat snap-back).
 *   Reverse (shape → logo) is the same path run backwards.
 *
 * Runtime port: head, dots and waves are emitted as 128 index-stable points
 * for any state (a point(k) hook can evaluate them directly — no per-frame
 * resample, no start-index drift); the strokes are static targets moved by a
 * per-point map.
 */
import { align, resampleClosed, logoOutlines, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

// ------------------------------------------------------------------- helpers
const rad = (d) => (d * Math.PI) / 180;
const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t));
const smooth = (a, b, t) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const mix = (a, b, t) => a + (b - a) * t;
const centroid = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);

function curvatureCurve(start, theta0, segs, step) {
  const out = [start];
  let [x, y] = start;
  let th = rad(theta0);
  for (const [len, k0, k1] of segs) {
    const n = Math.max(2, Math.ceil(len / step));
    const ds = len / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      th += rad(k0 + ((k1 - k0) * (1 - Math.cos(Math.PI * t))) / 2) * ds;
      x += Math.cos(th) * ds;
      y += Math.sin(th) * ds;
      out.push([x, y]);
    }
  }
  return out;
}

const cumLen = (p) => {
  const c = [0];
  for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return c;
};

function resampleOpen(poly, n) {
  const cum = cumLen(poly);
  const total = cum[cum.length - 1];
  const out = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const target = (k / (n - 1)) * total;
    while (j < cum.length - 1 && cum[j] < target) j++;
    const t = clamp((target - cum[j - 1]) / (cum[j] - cum[j - 1] || 1));
    out.push([mix(poly[j - 1][0], poly[j][0], t), mix(poly[j - 1][1], poly[j][1], t)]);
  }
  return out;
}

/** Monotone cubic (PCHIP) through knots [[x, y], …]: smooth, no overshoot. */
function pchip(ks) {
  const n = ks.length;
  const h = [];
  const d = [];
  for (let i = 0; i < n - 1; i++) {
    h.push(ks[i + 1][0] - ks[i][0]);
    d.push((ks[i + 1][1] - ks[i][1]) / h[i]);
  }
  const m = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) continue;
    const w1 = 2 * h[i] + h[i - 1];
    const w2 = h[i] + 2 * h[i - 1];
    m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  }
  return (x) => {
    if (x <= ks[0][0]) return ks[0][1];
    if (x >= ks[n - 1][0]) return ks[n - 1][1];
    let i = 0;
    while (x > ks[i + 1][0]) i++;
    const t = (x - ks[i][0]) / h[i];
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ks[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ks[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
  };
}

/** Brush outline along an open centreline; bias > 0 pushes width to the curl's inside. */
function brushBias(centre, width, bias) {
  const cum = cumLen(centre);
  const total = cum[cum.length - 1];
  const left = [];
  const right = [];
  centre.forEach((p, i) => {
    const a = centre[Math.max(i - 1, 0)];
    const b = centre[Math.min(i + 1, centre.length - 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const s = cum[i] / total;
    const w = width(s) / 2;
    const k = bias(s);
    left.push([p[0] + nx * w * (1 + k), p[1] + ny * w * (1 + k)]);
    right.push([p[0] - nx * w * (1 - k), p[1] - ny * w * (1 - k)]);
  });
  return [...left, ...right.reverse()];
}

const disc = (c, r, n = 180) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * 2 * Math.PI), c[1] + r * Math.sin((i / n) * 2 * Math.PI)]);
const area = (pts) => Math.abs(pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) / 2);
const boxOf = (pts) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
};

// ---- signed distance fields + marching squares (for true fillets) ----------
function sdPoly(px, py, poly) {
  let d = Infinity;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0];
    const ay = poly[j][1];
    const ex = poly[i][0] - ax;
    const ey = poly[i][1] - ay;
    const wx = px - ax;
    const wy = py - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1));
    d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    if (ay > py !== poly[i][1] > py && px < ax + ((py - ay) * ex) / ey) inside = !inside;
  }
  return (inside ? -1 : 1) * Math.sqrt(d);
}

function isoLoops(f, nx, ny, x0, y0, h) {
  const pts = new Map();
  const adj = new Map();
  const node = (i, j, d) => {
    const k = ((j * nx + i) << 1) | d;
    if (!pts.has(k)) {
      const a = f[i + j * nx];
      const b = d ? f[i + (j + 1) * nx] : f[i + 1 + j * nx];
      const t = a / (a - b);
      pts.set(k, d ? [x0 + i * h, y0 + (j + t) * h] : [x0 + (i + t) * h, y0 + j * h]);
    }
    return k;
  };
  const link = (a, b) => {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b);
    adj.get(b).push(a);
  };
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const v = [f[i + j * nx], f[i + 1 + j * nx], f[i + 1 + (j + 1) * nx], f[i + (j + 1) * nx]];
      const s = v.map((x) => x < 0);
      const T = s[0] !== s[1] ? node(i, j, 0) : -1;
      const R = s[1] !== s[2] ? node(i + 1, j, 1) : -1;
      const B = s[2] !== s[3] ? node(i, j + 1, 0) : -1;
      const L = s[3] !== s[0] ? node(i, j, 1) : -1;
      const es = [T, R, B, L].filter((e) => e >= 0);
      if (es.length === 2) link(es[0], es[1]);
      else if (es.length === 4) {
        if ((v[0] + v[1] + v[2] + v[3]) / 4 < 0 === s[0]) {
          link(T, R);
          link(B, L);
        } else {
          link(L, T);
          link(R, B);
        }
      }
    }
  const seen = new Set();
  const loops = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop = [];
    let prev = -1;
    let cur = start;
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur);
      loop.push(pts.get(cur));
      const nb = adj.get(cur);
      const nxt = nb[0] !== prev ? nb[0] : nb[1];
      prev = cur;
      cur = nxt;
    }
    if (loop.length > 8) loops.push(loop);
  }
  return loops;
}

/** Iso-contour sdf = level over a box, as one closed outline (the largest loop). */
function outlineOf(sdf, box, h, level = 0) {
  const pad = 6 * h + Math.abs(level);
  const x0 = box[0] - pad;
  const y0 = box[2] - pad;
  const nx = Math.ceil((box[1] - box[0] + 2 * pad) / h) + 1;
  const ny = Math.ceil((box[3] - box[2] + 2 * pad) / h) + 1;
  const f = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[i + j * nx] = sdf(x0 + i * h, y0 + j * h) - level;
  return isoLoops(f, nx, ny, x0, y0, h).reduce((a, b) => (area(b) > area(a) ? b : a));
}

/** Union of shapes (as SDFs), morphologically closed by r: fillets the creases only. */
function closedUnion(sdfs, box, r, h) {
  const sdf = (x, y) => Math.min(...sdfs.map((f) => f(x, y)));
  const dil = resampleClosed(outlineOf(sdf, box, h, r), 700);
  return outlineOf((x, y) => sdPoly(x, y, dil), boxOf(dil), h, -r);
}



const NS = 64;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function resampleFrame(C, wl, wr, n) {
  const cum = cumLen(C);
  const total = cum.at(-1);
  const out = { C: [], wl: [], wr: [] };
  let j = 1;
  for (let k = 0; k < n; k++) {
    const t0 = (k / (n - 1)) * total;
    while (j < C.length - 1 && cum[j] < t0) j++;
    const t = clamp((t0 - cum[j - 1]) / (cum[j] - cum[j - 1] || 1));
    out.C.push([mix(C[j - 1][0], C[j][0], t), mix(C[j - 1][1], C[j][1], t)]);
    out.wl.push(mix(wl[j - 1], wl[j], t));
    out.wr.push(mix(wr[j - 1], wr[j], t));
  }
  return out;
}

function intrinsic({ C, wl, wr }) {
  const n = C.length;
  const h = [];
  for (let j = 0; j < n - 1; j++) h.push(Math.atan2(C[j + 1][1] - C[j][1], C[j + 1][0] - C[j][0]));
  const tau = [];
  for (let j = 0; j < n - 2; j++) tau.push(wrap(h[j + 1] - h[j]));
  const m = (n >> 1) - 1;
  const tauMean = tau.reduce((x, y) => x + y, 0) / tau.length;
  return { Lam: cumLen(C).at(-1), tau, tauMean, wl, wr, M: [(C[m][0] + C[m + 1][0]) / 2, (C[m][1] + C[m + 1][1]) / 2], H: h[m] };
}

function outlineFrom(f, M, H, s = 1) {
  const n = f.wl.length;
  const m = (n >> 1) - 1;
  const ds = (f.Lam * s) / (n - 1);
  const h = new Array(n - 1);
  h[m] = H;
  for (let j = m; j < n - 2; j++) h[j + 1] = h[j] + f.tau[j];
  for (let j = m; j > 0; j--) h[j - 1] = h[j] - f.tau[j - 1];
  const C = new Array(n);
  C[m] = [M[0] - (Math.cos(h[m]) * ds) / 2, M[1] - (Math.sin(h[m]) * ds) / 2];
  C[m + 1] = [M[0] + (Math.cos(h[m]) * ds) / 2, M[1] + (Math.sin(h[m]) * ds) / 2];
  for (let j = m + 1; j < n - 1; j++) C[j + 1] = [C[j][0] + Math.cos(h[j]) * ds, C[j][1] + Math.sin(h[j]) * ds];
  for (let j = m; j > 0; j--) C[j - 1] = [C[j][0] - Math.cos(h[j - 1]) * ds, C[j][1] - Math.sin(h[j - 1]) * ds];
  const left = [];
  const right = [];
  for (let j = 0; j < n; j++) {
    const hh = j === 0 ? h[0] : j === n - 1 ? h[n - 2] : Math.atan2(Math.sin(h[j - 1]) + Math.sin(h[j]), Math.cos(h[j - 1]) + Math.cos(h[j]));
    const nx = -Math.sin(hh);
    const ny = Math.cos(hh);
    left.push([C[j][0] + nx * f.wl[j] * s, C[j][1] + ny * f.wl[j] * s]);
    right.push([C[j][0] - nx * f.wr[j] * s, C[j][1] - ny * f.wr[j] * s]);
  }
  return [...left, ...right.reverse()];
}

/**
 * A logo crescent in brush space. Fit a circle to it (its curvature centre),
 * then cast rays from that centre: each ray is normal to the band, so its two
 * hits give the centreline point and the half-width on each side. Oriented to
 * turn clockwise like the clef path.
 */
function logoFrame(outline) {
  // Kasa circle fit: x² + y² + Dx + Ey + F = 0
  let sxx = 0, sxy = 0, syy = 0, sx = 0, sy = 0, sz = 0, sxz = 0, syz = 0;
  const n0 = outline.length;
  for (const [x, y] of outline) {
    const z = x * x + y * y;
    sxx += x * x; sxy += x * y; syy += y * y; sx += x; sy += y; sz += z; sxz += x * z; syz += y * z;
  }
  const M3 = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n0]];
  const v3 = [-sxz, -syz, -sz];
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d0 = det(M3);
  const col = (c) => M3.map((row, r) => row.map((x, j) => (j === c ? v3[r] : x)));
  const D = det(col(0)) / d0;
  const E = det(col(1)) / d0;
  const O = [-D / 2, -E / 2];
  const ang = (q) => Math.atan2(q[1] - O[1], q[0] - O[0]);
  const cm = centroid(outline);
  const am = ang(cm);
  let lo = 0, hi = 0;
  for (const q of outline) {
    const d = wrap(ang(q) - am);
    lo = Math.min(lo, d);
    hi = Math.max(hi, d);
  }
  const C = [];
  const w = [];
  for (let j = 0; j < NS; j++) {
    const phi = am + mix(lo, hi, j / (NS - 1)); // increasing angle = clockwise on screen
    const dx = Math.cos(phi);
    const dy = Math.sin(phi);
    let rmin = Infinity, rmax = -Infinity;
    for (let k = 0; k < n0; k++) {
      const [ax, ay] = outline[k];
      const [bx, by] = outline[(k + 1) % n0];
      // ray O + t(dx, dy) against segment a→b
      const ex = bx - ax, ey = by - ay;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((ax - O[0]) * ey - (ay - O[1]) * ex) / den;
      const sgm = ((ax - O[0]) * dy - (ay - O[1]) * dx) / den;
      if (t > 0 && sgm >= 0 && sgm <= 1) {
        rmin = Math.min(rmin, t);
        rmax = Math.max(rmax, t);
      }
    }
    if (!isFinite(rmin)) {
      // past a tip: fall back to the nearest outline radius
      const r = Math.hypot(...outline.reduce((a, q) => (Math.abs(wrap(ang(q) - phi)) < Math.abs(wrap(ang(a) - phi)) ? q : a)).map((v, k) => v - O[k]));
      rmin = rmax = r;
    }
    const rc = (rmin + rmax) / 2;
    C.push([O[0] + dx * rc, O[1] + dy * rc]);
    w.push((rmax - rmin) / 2);
  }
  w[0] = 0;
  w[NS - 1] = 0;
  return resampleFrame(C, w, w, NS);
}


// ---------------------------------------------------------------- more helpers
const signed = (pts) => pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) / 2;
/** Gaussian smoothing of a sampled array (ends clamped), strength 0…1 blends it in. */
function smoothArr(a, sigma, k = 1) {
  if (k <= 0 || sigma <= 0) return a;
  const r = Math.ceil(sigma * 2.5);
  const out = a.map((_, i) => {
    let s = 0;
    let w = 0;
    for (let j = -r; j <= r; j++) {
      const q = Math.min(a.length - 1, Math.max(0, i + j));
      const g = Math.exp(-(j * j) / (2 * sigma * sigma));
      s += a[q] * g;
      w += g;
    }
    return s / w;
  });
  return a.map((v, i) => mix(v, out[i], k));
}
/** Closed-curve Gaussian smoothing with per-point strength (for local fairing). */
function fairClosed(pts, sigma, weight) {
  const n = pts.length;
  const r = Math.ceil(sigma * 2.5);
  return pts.map((p, i) => {
    const k = weight(p, i);
    if (k <= 0) return p;
    let sx = 0;
    let sy = 0;
    let w = 0;
    for (let j = -r; j <= r; j++) {
      const q = pts[(i + j + n) % n];
      const g = Math.exp(-(j * j) / (2 * sigma * sigma));
      sx += q[0] * g;
      sy += q[1] * g;
      w += g;
    }
    return [mix(p[0], sx / w, k), mix(p[1], sy / w, k)];
  });
}

// ------------------------------------------------------------------ parameters
const P = {
  headR: 0.56, // the ball (solid at rest: the classic clef read at any size)
  phi: 195, // where the neck leaves the ball
  w0: 0.36, // neck start width: its outer edge starts exactly on the ball's rim, tangent
  curve: [
    [0.9, 18, 55],
    [1.5, 55, 48],
    [1.6, 48, 28],
    [1.6, 28, 22],
    [1.75, 20, 21], // no end flick: the tail runs out straight into its needle
  ],
  width: [
    [0, 0.36],
    [0.9, 0.27],
    [1.6, 0.18],
    [2.5, 0.42],
    [3.45, 0.6],
    [3.85, 0.62],
  ],
  taper: 1.7, // the logo's own taper from the heaviest point
  needle: 0.3, // the last 30% of the taper runs to a true point (a needle, not a bullet)
  bias: [
    [0, 0],
    [1.75, 0],
    [3.15, -0.35],
    [4.55, -0.25],
    [5.95, 0],
    [7.35, 0],
  ],
  cuts: [1.2, 2.95, 4.75], // head | top | descent | tail
  seam: 0.33,
  seamPow: 1.6,
  fillet: 0.3,
  fair: { at: 200, span: 34, sigma: 9 }, // fairs the ball→neck join on the outer contour (deg, deg, samples)
  // the speaker: the ball is a cone. Solid at rest; on the inhale the cap sinks
  // and the cone's mouth shows as one white ")" (the logo's crescent) facing the dots
  mouth: { r: 0.35, w: 0.21 }, // centre and tip angle follow from the equal-edge construction
  swell: 0.12, // the ball swells this much when the cone punches out
  dot: { x: 3.12, y: 0.5, r: 0.27, len: 1.04, tail: 1.1, peak: 0.52 },
  fire: { lam: 1.3, w: 0.21, drho: 0.75, seam: 0.14, gap: 0.3, lamFly: 0.45, flyDrho: 1.25, thin: 0.55, hide: 0.82 },
  Y: [44, 552],
};

// ------------------------------------------------------------------ geometry
const NH = { outer: 92, slit: 2, half: 8, cap: 16 }; // edges: 2 slit + 8 + 16 + 8 hole + 2 slit + 92 outer = 128, all the same length at rest

/**
 * The colon as the speaker's output port. Each dot is a short brush stroke on
 * a circle about the speaker (the ball). The same stroke, run out to a bigger
 * circle, longer and thinner, is half of a ")" shockwave whose two halves meet
 * on the speaker's axis with tapered seams (one seamless wave).
 *   f  ≥ 0  fire: 0 rest · ~0.75 two crescents tip to tip · 1 one ")" · >1 flying out, thinning
 *   ni ≤ 0  drawn in & fattened (inhale / absorbing the wave)
 * Always 64 centre samples → exactly 128 outline points, index-stable for any
 * (f, ni), so a runtime point(k) hook can evaluate it directly.
 */
function waveDot(side, f, ni = 0, asFrame = false, thin = false) {
  const n = 63;
  const d = P.dot;
  const fw = P.fire;
  const D = [d.x, side * d.y];
  const rho0 = Math.hypot(D[0], D[1]);
  const th0 = Math.atan2(D[1], D[0]);
  const e = clamp(f);
  const g = Math.max(0, f - 1);
  const eP = smooth(0, 1, e);
  const eW = e ** 0.7;
  // thin: the hidden sliver starts short (it fits the round dot) and lengthens as it leaves
  const lam0 = 2 * d.r * (thin ? 0.92 * mix(0.5, 1, smooth(0.05, 0.55, f)) : d.len) * (1 + 0.3 * ni);
  const W0 = 2 * d.r * 0.98 * (1 - 0.3 * ni);
  const rho0i = rho0 + 0.4 * ni;
  const Lam = 2 * fw.lam + g * fw.lamFly;
  const rho1 = rho0 + fw.drho + g * fw.flyDrho;
  const o = mix(-fw.gap, 1, smooth(0.72, 1, e));
  const half = 0.5 + fw.seam * o;
  const tw = fw.seam * (o > 0 ? 1 : 0.85);
  const uPk = d.peak;
  const C = [];
  const Wd = [];
  for (let i = 0; i <= n; i++) {
    const u = (1 - Math.cos((Math.PI * i) / n)) / 2; // denser at the ends: round dot ends, sharp wave tips
    const ar = th0 + side * (0.5 - u) * (lam0 / rho0i);
    const t = u * half;
    const akk = side < 0 ? (t - 0.5) * (Lam / rho1) : (0.5 - t) * (Lam / rho1);
    const a = mix(ar, akk, eP);
    const r = mix(rho0i, rho1, eP);
    C.push([r * Math.cos(a), r * Math.sin(a)]);
    const v = u < uPk ? (0.5 * u) / uPk : 0.5 + (0.5 * (u - uPk)) / (1 - uPk);
    // rest: the dot (round head toward the axis); thin: a sliver of the wave, hidden inside the dot
    const wr = thin ? fw.w * Math.sin(Math.PI * u) ** 0.75 : W0 * (4 * clamp(v) * (1 - clamp(v))) ** (0.5 * mix(d.tail, 1, u));
    let wk = fw.w * Math.sin(Math.PI * Math.min(t, 0.5)) ** 0.75;
    if (t > half - tw) wk *= Math.cos((Math.PI / 2) * Math.min(1, (t - (half - tw)) / tw)) ** 1.3;
    Wd.push(mix(wr, wk, eW) * (1 - fw.thin * Math.min(1, g / 0.6)));
  }
  if (asFrame) {
    // brush-space consumers want uniform arc-length samples
    const fr0 = resampleFrame(C, Wd.map((w) => w / 2), Wd.map((w) => w / 2), n + 1);
    return fr0;
  }
  const left = [];
  const right = [];
  C.forEach((p, i) => {
    const a = C[Math.max(i - 1, 0)];
    const b = C[Math.min(i + 1, n)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    left.push([p[0] + (nx * Wd[i]) / 2, p[1] + (ny * Wd[i]) / 2]);
    right.push([p[0] - (nx * Wd[i]) / 2, p[1] - (ny * Wd[i]) / 2]);
  });
  return [...left, ...right.reverse()];
}
/** Where a dot's centre is for a given draw-in. */
const dotCentre = (side, ni = 0) => {
  const d = P.dot;
  const rho = Math.hypot(d.x, d.y) + 0.4 * ni;
  const a = Math.atan2(side * d.y, d.x);
  return [rho * Math.cos(a), rho * Math.sin(a)];
};
/** The wave piece: hidden inside its dot at rest, fired out of it on the kick. */
function wavePiece(side, f, ni = 0) {
  const fe = Math.max(0, f);
  const nn = ni * (1 - smooth(0, 0.3, fe));
  const pts = waveDot(side, fe, nn, false, true);
  const k = mix(P.fire.hide, 1, smooth(0.02, 0.32, fe));
  if (k === 1) return pts;
  const c = dotCentre(side, nn);
  return pts.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
}

function geometry() {
  const start = [(P.headR - P.w0 / 2) * Math.cos(rad(P.phi)), (P.headR - P.w0 / 2) * Math.sin(rad(P.phi))];
  const th0 = P.phi + 90 - 360;
  const main = curvatureCurve(start, th0, P.curve, 0.004);
  const L = cumLen(main).at(-1);
  const EXT = 2;
  const dir = [Math.cos(rad(th0)), Math.sin(rad(th0))];
  const lead = Array.from({ length: 400 }, (_, i) => [start[0] - dir[0] * EXT * (1 - i / 400), start[1] - dir[1] * EXT * (1 - i / 400)]);
  const N = 12000;
  const path = resampleOpen([...lead, ...main], N);
  const step = (L + EXT) / (N - 1);
  const idx = (s) => clamp(Math.round((s + EXT) / step), 0, N - 1);
  const sub = (sa, sb, n) => resampleOpen(path.slice(idx(sa), idx(sb) + 1), n);

  // width: calligraphic knots, then the logo's taper, ending in a true needle
  const [sMax, wMax] = P.width.at(-1);
  const Wk = pchip(P.width);
  const decay = (d) => wMax * Math.exp((-P.taper * d * d) / (d + 0.15));
  const d0 = 1 - P.needle;
  const W = (s) => {
    if (s <= sMax) return Wk(s);
    const d = clamp((s - sMax) / (L - sMax));
    if (d <= d0) return decay(d);
    const x = clamp((d - d0) / P.needle);
    return decay(d) * (1 - x * x) ** 0.85;
  };
  const B = pchip(P.bias.map(([s, b]) => [Math.min(s, L), b]));

  const c = P.cuts;
  const ranges = [[0, c[0]], [c[0], c[1]], [c[1], c[2]], [c[2], L]];
  const seam = P.seam;
  // pointed seams: at rest each seam lies wholly inside its neighbour's full
  // width (the union is unchanged), and an exposed end in flight is a true point
  const cosTaper = (x) => Math.cos((Math.PI / 2) * Math.min(1, x)) ** P.seamPow;
  /**
   * Stroke crescent k (slid back along the path by D). X > 0 lengthens each
   * seam taper inward by X: the piece's ends become slender points (how a
   * landed piece waits for its neighbours); X = 0 is the seamless rest form.
   */
  function strokePiece(k, D = 0, n = 260, frame = false, X = 0, Xe = X) {
    const [a, b] = ranges[k];
    const first = k === 0;
    const last = k === ranges.length - 1;
    const A = first ? a : a - seam;
    const Bn = last ? b : b + seam;
    const width = (u) => {
      const sr = A + (Bn - A) * u;
      let f = 1;
      if (!first && sr < a + X) f = Math.min(f, cosTaper((a + X - sr) / (seam + X)));
      if (!last && sr > b - Xe) f = Math.min(f, cosTaper((sr - (b - Xe)) / (seam + Xe)));
      return W(clamp(sr - D, 0, L)) * Math.max(0, f);
    };
    const bias = (u) => B(clamp(A + (Bn - A) * u - D, 0, L));
    const C = sub(A - D, Bn - D, n);
    if (!frame) return brushBias(C, width, bias);
    const u = (j) => j / (n - 1);
    return { C, wl: C.map((_, j) => (width(u(j)) / 2) * (1 + bias(u(j)))), wr: C.map((_, j) => (width(u(j)) / 2) * (1 - bias(u(j)))) };
  }

  // ---- the head: ball + neck as one filleted teardrop, the join faired ----
  const R = P.headR;
  const neck = strokePiece(0);
  let outer = closedUnion([(x, y) => Math.hypot(x, y) - R, (x, y) => sdPoly(x, y, neck)], boxOf([...neck, ...disc([0, 0], R)]), P.fillet, 0.005);
  outer = resampleClosed(outer, 900);
  // fair the curvature step where the rim hands over to the neck's outer edge
  const fa = P.fair;
  outer = fairClosed(outer, fa.sigma, (p) => {
    const r = Math.hypot(p[0], p[1]);
    if (r < R * 0.8 || r > R * 1.6) return 0;
    const ang = (Math.atan2(p[1], p[0]) * 180) / Math.PI;
    const da = Math.abs(((ang - fa.at + 540) % 360) - 180);
    return 1 - smooth(fa.span * 0.4, fa.span, da);
  });
  outer = fairClosed(outer, fa.sigma, (p) => {
    const r = Math.hypot(p[0], p[1]);
    if (r < R * 0.8 || r > R * 1.6) return 0;
    const ang = (Math.atan2(p[1], p[0]) * 180) / Math.PI;
    const da = Math.abs(((ang - fa.at + 540) % 360) - 180);
    return 1 - smooth(fa.span * 0.4, fa.span, da);
  });
  // orient (negative shoelace) and start at the rim point at 3 o'clock
  if (signed(outer) > 0) outer = outer.reverse();
  let i0 = 0;
  outer.forEach((p, i) => {
    if (Math.hypot(p[0] - R, p[1]) < Math.hypot(outer[i0][0] - R, outer[i0][1])) i0 = i;
  });
  outer = [...outer.slice(i0), ...outer.slice(0, i0)];
  outer[0] = [R, 0];
  outer = resampleClosed(outer, 4000);
  /**
   * The head is an equilateral 128-gon: every edge has the same length h, so
   * the engine's uniform 128-point resample reproduces it exactly — the
   * zero-width slit and the closed mouth never get their corners cut.
   * Outer contour: 92 equal chords from the rim point J round to J.
   */
  const walk = (h) => {
    const pts = [outer[0]];
    let j = 0;
    for (let k = 1; k < NH.outer; k++) {
      const c = pts[k - 1];
      while (j < outer.length - 1 && Math.hypot(outer[j][0] - c[0], outer[j][1] - c[1]) < h) j++;
      // refine between j-1 and j to land exactly at chord distance h
      const a = outer[Math.max(0, j - 1)];
      const b = outer[j];
      let lo = 0;
      let hi = 1;
      for (let it = 0; it < 30; it++) {
        const t = (lo + hi) / 2;
        const q = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
        if (Math.hypot(q[0] - c[0], q[1] - c[1]) < h) lo = t;
        else hi = t;
      }
      pts.push([mix(a[0], b[0], lo), mix(a[1], b[1], lo)]);
    }
    return pts;
  };
  let hLo = 0.02;
  let hHi = 0.09;
  let ring = null;
  for (let it = 0; it < 50; it++) {
    const h = (hLo + hHi) / 2;
    const pts = walk(h);
    const close = Math.hypot(pts.at(-1)[0] - outer[0][0], pts.at(-1)[1] - outer[0][1]);
    // too short a step leaves the last point short of J (a closing chord longer than h)
    if (close > h) hLo = h;
    else hHi = h;
    ring = pts;
  }
  const hEdge = (hLo + hHi) / 2;
  const outerN = ring;

  const m = P.mouth;
  const dPhi = 2 * Math.asin(hEdge / (2 * m.r));
  const beta = NH.half * dPhi; // the crescent's tips (rad)
  const mE = R - m.r - NH.slit * hEdge; // mouth centre: the slit is exactly 2 edges
  /**
   * The head outline with the cone's mouth open by `open` (0 = solid ball).
   * The mouth is the white crescent between the mouth circle and the dust
   * cap's circle (shifted left and a touch bigger, so the tips stay put): the
   * cap sinks back and the logo's ")" opens in the ball. A zero-width radial
   * slit at 3 o'clock joins it to the outer contour (either fill rule).
   * Exactly 128 vertices, index-stable for any opening.
   */
  function headOutline(open = 0) {
    const w = m.w * clamp(open);
    const cb = Math.cos(beta);
    let lo = 0;
    let hi = (2 * w) / (1 - cb) + 1e-9;
    for (let it = 0; it < 40 && w > 0; it++) {
      const dm = (lo + hi) / 2;
      const wd = m.r + dm - Math.sqrt(m.r * m.r + 2 * m.r * dm * cb + dm * dm);
      if (wd < w) lo = dm;
      else hi = dm;
    }
    const dl = w > 0 ? (lo + hi) / 2 : 0;
    const rc = Math.sqrt(m.r * m.r + 2 * m.r * dl * cb + dl * dl);
    const psi = Math.atan2(m.r * Math.sin(beta), m.r * cb + dl);
    const mouth = (phi) => [mE + m.r * Math.cos(phi), m.r * Math.sin(phi)];
    const cap = (a) => [mE - dl + rc * Math.cos(a), rc * Math.sin(a)];
    const J = [R, 0];
    const Q = mouth(0);
    const slit = (t) => [mix(J[0], Q[0], t), 0];
    const out = [J, slit(0.5), Q];
    for (let j = 1; j <= NH.half; j++) out.push(mouth((beta * j) / NH.half)); // to the lower tip (clockwise)
    for (let j = 1; j < NH.cap; j++) out.push(cap(psi - (2 * psi * j) / NH.cap)); // the cap's edge, back up
    out.push(mouth(-beta)); // the upper tip
    for (let j = 1; j < NH.half; j++) out.push(mouth(-beta + (beta * j) / NH.half));
    out.push(Q, slit(0.5), J);
    return [...out, ...outerN.slice(1)];
  }
  /**
   * The closed keyhole is a zero-area tree (slit, then the lower and upper arcs
   * of the closed mouth, each walked out and back). grow ∈ [0, 1] extends it
   * from the rim point: used once, as the bloomed ball hands over to the rest
   * outline, so even an index-free probe sees no jump.
   */
  const KEY = (() => {
    // [branch, depth in edges] per keyhole vertex: 0 slit, 1 lower arc, -1 upper arc
    const t = [[0, 0], [0, 1], [0, 2]];
    for (let j = 1; j <= NH.half; j++) t.push([1, 2 + j]);
    for (let j = 1; j < NH.cap; j++) t.push(j < NH.half ? [1, 2 + NH.half - j] : j === NH.half ? [0, 2] : [-1, 2 + j - NH.half]);
    t.push([-1, 2 + NH.half]);
    for (let j = 1; j < NH.half; j++) t.push([-1, 2 + NH.half - j]);
    t.push([0, 2], [0, 1], [0, 0]);
    return t;
  })();
  function headGrow(grow) {
    const base = headOutline(0);
    const Ls = NH.slit * hEdge;
    return base.map((q, k) => {
      if (k >= KEY.length) return q;
      const [b, dEdges] = KEY[k];
      const d = grow * dEdges * hEdge;
      if (d <= Ls) return [R - d, 0];
      const phi = b * (d - Ls) / m.r; // arc length along the closed mouth
      return [mE + m.r * Math.cos(phi), m.r * Math.sin(phi)];
    });
  }

  // the curl's hollow (its curvature centre over top + descent): the vortex the transit turns about
  const hp = sub(c[0], c[2], 80);
  const hollow = (() => {
    let sxx = 0, sxy = 0, syy = 0, sx = 0, sy = 0, sz = 0, sxz = 0, syz = 0;
    for (const [x, y] of hp) {
      const z = x * x + y * y;
      sxx += x * x; sxy += x * y; syy += y * y; sx += x; sy += y; sz += z; sxz += x * z; syz += y * z;
    }
    const M3 = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, hp.length]];
    const v3 = [-sxz, -syz, -sz];
    const det = (q) => q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]);
    const d0 = det(M3);
    const col = (cc) => M3.map((row, r) => row.map((x, j) => (j === cc ? v3[r] : x)));
    return [-det(col(0)) / d0 / 2, -det(col(1)) / d0 / 2];
  })();

  return {
    outer: outerN, hEdge, headOutline, headGrow, strokePiece, ranges, L, R, path, idx, hollow,
    strokes: [1, 2, 3].map((k) => strokePiece(k)),
  };
}

// logo order [L0, R0, L1, R1, L2, R2, L3, R3]: the left nest winds up into the
// clef (outer → inner: tail, descent, top, head); the right nest collapses into
// one shockwave — inner pair → upper half, outer pair → lower half — that
// condenses into the colon (dots visible, wave pieces hidden in them)
const ROLE = ["tail", "dotLo", "descent", "waveLo", "top", "dotHi", "head", "waveHi"];
const STROKE_K = { head: 0, top: 1, descent: 2, tail: 3 };
const HOLE_N = 2 * NH.slit + 2 * NH.half + NH.cap; // vertices before the outer contour (J … J')

const G = geometry();
const REST_SH = {
  head: G.headOutline(0),
  top: G.strokes[0],
  descent: G.strokes[1],
  tail: G.strokes[2],
  dotHi: waveDot(-1, 0),
  dotLo: waveDot(1, 0),
  waveHi: wavePiece(-1, 0),
  waveLo: wavePiece(1, 0),
};
// fit into logo space: height P.Y, bbox centred on CX (ignoring the hidden waves)
const bb = boxOf(["head", "top", "descent", "tail", "dotHi", "dotLo"].flatMap((r) => REST_SH[r]));
const K = (P.Y[1] - P.Y[0]) / (bb[3] - bb[2]);
const OFF = [CX - ((bb[0] + bb[1]) / 2) * K, (P.Y[0] + P.Y[1]) / 2 - ((bb[2] + bb[3]) / 2) * K];
const toLogo = ([x, y]) => [OFF[0] + x * K, OFF[1] + y * K];
export const STAFF = K;
const BALL = toLogo([0, 0]);
const HOLLOW = toLogo(G.hollow);

// ------------------------------------------------------------------ hold motion
/**
 * build(q) is the per-frame map (what a runtime point()/frame() pair computes).
 *   sy, tilt, lift, dx  whole-glyph thump: squash about a low pivot + recoil against the shot
 *   cone   the ball is the speaker: < 0 the cap sinks and the white ")" opens (up to −1);
 *          > 0 the cone punches out and the ball swells
 *   fire   the shockwave: 0 hidden in the dots · 1 one ")" · > 1 flying out and thinning
 *   dot    the dots' draw-in (≤ 0): drawn in & fattened (inhale, recoil, absorbing the wave)
 *   tail   the tail rings like a plucked string
 * The dots are always on screen; the wave is its own pair of pieces.
 */
const PIVOT = [CX, CY + 70];
const tA = toLogo(G.path[G.idx(G.ranges[3][0])]);
const tE = toLogo(G.path[G.idx(G.L)]);
const tLen = Math.hypot(tE[0] - tA[0], tE[1] - tA[1]);
const tDir = [(tE[0] - tA[0]) / tLen, (tE[1] - tA[1]) / tLen];
const TN = [tDir[1], -tDir[0]];
const BALL_R = G.R * K;

function A(q, px, py) {
  const sy = q.sy ?? 1;
  const sx = sy ** -0.5;
  const a = rad(q.tilt ?? 0);
  const u = (px - PIVOT[0]) * sx;
  const v = (py - PIVOT[1]) * sy;
  return [PIVOT[0] + u * Math.cos(a) - v * Math.sin(a) + (q.dx ?? 0), PIVOT[1] + u * Math.sin(a) + v * Math.cos(a) + (q.lift ?? 0)];
}
/** The ball moves rigidly (stays round) and swells with the cone. */
function ballMap(q, px, py) {
  const sy = q.sy ?? 1;
  const gk = sy ** 0.25 * (1 + Math.max(0, q.cone ?? 0) * P.swell);
  const a = rad(q.tilt ?? 0);
  const lx = px - BALL[0];
  const ly = py - BALL[1];
  const c0 = A(q, BALL[0], BALL[1]);
  return [c0[0] + gk * (lx * Math.cos(a) - ly * Math.sin(a)), c0[1] + gk * (lx * Math.sin(a) + ly * Math.cos(a))];
}
function strokeMap(role, q, x, y) {
  const w = smooth(BALL_R * 1.0, BALL_R * 2.4, Math.hypot(x - BALL[0], y - BALL[1]));
  const r = w < 1 ? ballMap(q, x, y) : null;
  let px = x;
  let py = y;
  if (role === "tail" && q.tail) {
    const u = ((x - tA[0]) * tDir[0] + (y - tA[1]) * tDir[1]) / tLen;
    const amp = q.tail * 0.3 * K * smooth(0.05, 1.05, u) ** 1.5;
    px += TN[0] * amp;
    py += TN[1] * amp;
  }
  const f = A(q, px, py);
  return r ? [mix(r[0], f[0], w), mix(r[1], f[1], w)] : f;
}
const REST_LOGO = Object.fromEntries(Object.entries(REST_SH).map(([k, v]) => [k, v.map(toLogo)]));
const ORIGIN = { head: BALL, dotHi: toLogo(dotCentre(-1)), dotLo: toLogo(dotCentre(1)), waveHi: toLogo(dotCentre(-1)), waveLo: toLogo(dotCentre(1)) };

export function build(q = {}) {
  return ROLE.map((role) => {
    let outline;
    if (role === "head") {
      const open = Math.max(0, -(q.cone ?? 0));
      outline = G.headOutline(open).map(toLogo).map(([x, y], k) => (k >= HOLE_N ? strokeMap("head", q, x, y) : ballMap(q, x, y)));
    } else if (role === "dotHi" || role === "dotLo") {
      outline = waveDot(role === "dotHi" ? -1 : 1, 0, Math.min(0, q.dot ?? 0)).map(toLogo).map(([x, y]) => A(q, x, y));
    } else if (role === "waveHi" || role === "waveLo") {
      outline = wavePiece(role === "waveHi" ? -1 : 1, q.fire ?? 0, Math.min(0, q.dot ?? 0)).map(toLogo).map(([x, y]) => A(q, x, y));
    } else {
      outline = REST_LOGO[role].map(([x, y]) => strokeMap(role, q, x, y));
    }
    return { outline, origin: ORIGIN[role] ?? centroid(REST_LOGO[role]), meta: { role } };
  });
}

/** Normalised attack/decay bump (0 for x ≤ 0, peak 1). */
const bump = (x, a, b) => {
  if (x <= 0) return 0;
  const pk = a * Math.log(1 + b / a);
  const f = (y) => (1 - Math.exp(-y / a)) * Math.exp(-y / b);
  return f(x) / f(pk);
};
/**
 * Hold parameters at time t (s), one kick per beat at 120 bpm — what a
 * runtime frame() computes. Every channel is continuous across the beat wrap:
 * the coil builds into the kick and is released by it.
 */
export function stateAt(t, bpm = 120) {
  const period = 60 / bpm;
  const tau = ((t % period) + period) % period;
  const pre = period - tau;
  const end = 1 - Math.exp(-pre / 0.03); // everything that rings has died by the next kick
  const coil = Math.max(Math.exp(-pre / 0.07), Math.exp(-tau / 0.014));
  const hit = (((1 - Math.exp(-tau / 0.012)) * Math.exp(-tau / 0.11) * Math.cos(2 * Math.PI * 3 * tau)) / 0.62) * end;
  const pos = Math.max(0, hit);
  const neg = Math.max(0, -hit);
  // off-beat ghost at ~0.6 beat: a smaller push whose echo pops just clear of the dots and snaps back
  const gh = bump(tau - 0.29, 0.016, 0.05) * end;
  const ghf = Math.exp(-(((tau - 0.318) / 0.03) ** 2)) * (tau > 0.29 ? 1 : smooth(0.27, 0.29, tau));
  const fire = (1.62 * (1 - Math.exp(-tau / 0.02)) * Math.exp(-((tau / 0.165) ** 4)) + 0.66 * ghf) * end;
  // the dots recoil as they fire, swell as the wave snaps back into them
  const dot = -0.5 * coil - 0.42 * Math.exp(-(((tau - 0.215) / 0.045) ** 2)) - 0.25 * Math.exp(-(((tau - 0.36) / 0.035) ** 2));
  const pluck = (1 - Math.exp(-tau / 0.02)) * Math.exp(-tau / 0.3) * Math.cos(2 * Math.PI * 4 * tau) * end;
  return {
    sy: 1 - 0.14 * pos + 0.045 * neg + 0.04 * coil - 0.05 * gh,
    tilt: 3.5 * pos - 1.5 * neg - 2.5 * coil + 1 * gh,
    lift: 14 * pos - 4 * neg - 5 * coil + 4 * gh,
    dx: -16 * pos + 4 * neg + 6 * coil - 5 * gh,
    cone: 1.3 * pos - 0.75 * neg - 1 * coil + 0.6 * gh,
    fire,
    dot,
    tail: pluck - 0.7 * coil + 0.3 * gh,
  };
}
export const POSES = {
  "inhale · cone opens": stateAt(0.485),
  "KICK · wave fired": stateAt(0.022),
  shockwave: stateAt(0.075),
  "snap back": stateAt(0.165),
};


// ------------------------------------------------------------------ transit
/**
 * Logo → clef (see the header): the right nest collapses into one ")" that
 * condenses into the colon; the left nest tightens and swings round the curl's
 * hollow into the stroke while the logo's heart blooms into the ball. Every
 * in-flight piece is a brush stroke (length, turning, widths): exact logo
 * crescent → canonical crescent → canonical target → exact target, so the
 * exact shapes appear only at take-off and landing. Reverse = run backwards.
 */
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const nearA = (a, ref) => {
  while (a - ref > Math.PI) a -= 2 * Math.PI;
  while (a - ref < -Math.PI) a += 2 * Math.PI;
  return a;
};

/** Outline from a brush form, the concave side clamped to the radius of curvature (no knots). */
function outlineSafe(f, M, H) {
  const n = f.wl.length;
  const ds = f.Lam / (n - 1);
  const wl = f.wl.slice();
  const wr = f.wr.slice();
  for (let j = 1; j < n - 1; j++) {
    const k = f.tau[j - 1] / ds;
    if (Math.abs(k) < 1e-9) continue;
    const rMax = 0.85 / Math.abs(k);
    if (k > 0) wl[j] = Math.min(wl[j], rMax);
    else wr[j] = Math.min(wr[j], rMax);
  }
  return outlineFrom({ ...f, wl, wr }, M, H);
}

/** A logo crescent's brush form, its blunt bullet ends eased to true points, its profile smoothed. */
function logoForm(logo) {
  const f = logoFrame(logo);
  const n = f.wl.length;
  const env = (j) => Math.sin((Math.PI * j) / (n - 1)) ** 0.35;
  const w = smoothArr(f.wl, 1.5).map((v, j) => v * env(j));
  return intrinsic({ C: f.C, wl: w, wr: w.slice() });
}

/**
 * A brush form's canonical crescent: same length, same total turning spread
 * evenly (a circular arc), widths re-profiled to a clean pointed swell of the
 * same area on each side. Mid-flight every piece is canonical, so nothing in
 * the air can dent, notch or beak; the exact shapes are blended in only near
 * take-off and landing.
 */
const PROF = Array.from({ length: NS }, (_, j) => Math.sin((Math.PI * j) / (NS - 1)) ** 0.7);
const PROF_MEAN = PROF.reduce((a, b) => a + b, 0) / NS;
function canon(f) {
  const tm = f.tau.reduce((a, b) => a + b, 0) / f.tau.length;
  const Wl = f.wl.reduce((a, b) => a + b, 0) / NS / PROF_MEAN;
  const Wr = f.wr.reduce((a, b) => a + b, 0) / NS / PROF_MEAN;
  return { ...f, tau: f.tau.map(() => tm), tauMean: tm, wl: PROF.map((v) => v * Wl), wr: PROF.map((v) => v * Wr) };
}
const mixForm = (a, b, t) => ({
  ...a,
  Lam: mix(a.Lam, b.Lam, t),
  tau: a.tau.map((v, j) => mix(v, b.tau[j], t)),
  tauMean: mix(a.tauMean, b.tauMean, t),
  wl: a.wl.map((v, j) => mix(v, b.wl[j], t)),
  wr: a.wr.map((v, j) => mix(v, b.wr[j], t)),
});

const fr = ({ C, wl, wr }) => ({ C: C.map(toLogo), wl: wl.map((v) => v * K), wr: wr.map((v) => v * K) });
const rev = (f) => ({ C: [...f.C].reverse(), wl: [...f.wr].reverse(), wr: [...f.wl].reverse() });

const TR = {
  fA: 1.0, // the shockwave the right nest collapses into = the hold's fire 1
  clock: 0.94,
  strokeLand: [0.385, 0.44], // the strokes take on their exact, seam-ended form together, in this window
  pieces: {
    // right nest: concentric arcs about the speaker; each neighbouring pair closes
    // into one arc (inner pair R2+R3 rising, outer pair R0+R1 dropping), then the
    // two halves meet tip to tip on the axis — one ")" — and condense into the colon
    dotHi: { win: [0.0, 0.33], condense: [0.48, 0.84], pair: "waveHi" },
    waveHi: { win: [0.0, 0.33], condense: [0.48, 0.84], pair: "dotHi" },
    dotLo: { win: [0.02, 0.35], condense: [0.48, 0.84], pair: "waveLo" },
    waveLo: { win: [0.02, 0.35], condense: [0.48, 0.84], pair: "dotLo" },
    // left nest: first it tightens about the curl's hollow, keeping its order,
    // then each arc swings to its place (descent over the top, top after it,
    // tail under); the heart condenses to a seed and blooms into the ball
    head: { win: [0.1, 0.42], seed: 0.62 },
    tail: { win: [0.06, 0.44], orbit: -1, nest: 2.3, turn: [0.3, 1] },
    descent: { win: [0.04, 0.44], orbit: 1, nest: 1.78, turn: [0.18, 1], close: 0.16, dip: 0.25, oc: [0, 0.3] },
    top: { win: [0.08, 0.44], orbit: 1, nest: 1.25, turn: [0.42, 1], oc: [0, 0.15], span: 105 },
  },
};
// every logo crescent's brush form (a right-nest pair merges into the mean of its two)
const SRC = Object.fromEntries(logoOutlines().map((o, i) => [ROLE[i], logoForm(resampleClosed(o))]));
const polS = (q) => [Math.atan2(q[1] - BALL[1], q[0] - BALL[0]), Math.hypot(q[0] - BALL[0], q[1] - BALL[1])];

const plans = new Map();
function plan(i, logo, target) {
  if (plans.has(i)) return plans.get(i);
  const role = ROLE[i];
  const c = TR.pieces[role];
  const src = logoForm(logo);
  let dst = src; // (the head blooms by a direct morph; it has no brush-space target)
  if (role in STROKE_K && role !== "head") dst = intrinsic(fr(G.strokePiece(STROKE_K[role], 0, NS, true)));
  else if (role === "dotHi" || role === "waveHi") dst = intrinsic(fr(waveDot(-1, TR.fA, 0, true)));
  else if (role === "dotLo" || role === "waveLo") dst = intrinsic(rev(fr(waveDot(1, TR.fA, 0, true))));
  const srcOut = outlineSafe(src, src.M, src.H);
  const dstOut = outlineSafe(dst, dst.M, dst.H);
  const pl = {
    role, c, src, dst, srcC: canon(src), dstC: canon(dst),
    dot: /^(dot|wave)/.test(role),
    side: /Hi$/.test(role) ? -1 : 1,
    logoA: align(srcOut, resampleClosed(logo, srcOut.length)),
    endT: align(dstOut, resampleClosed(target, dstOut.length)),
  };
  if (pl.dot) {
    const [a0, r0] = polS(src.M);
    const [a1, r1] = polS(dst.M);
    const mate = SRC[c.pair];
    const [am, rm] = polS(mate.M);
    const h0 = nearA(src.H - a0 - Math.PI / 2, 0);
    const hm = nearA(mate.H - am - Math.PI / 2, 0);
    // the pair's shared state: once merged (u ≈ 0.45) both pieces are one and the same arc
    pl.rad = { a0, r0, a1, r1, h0, aP: (a0 + am) / 2, rp: (r0 + rm) / 2, hP: (h0 + hm) / 2, h1: nearA(dst.H - a1 - Math.PI / 2, 0) };
    pl.pairC = mixForm(canon(src), canon(mate), 0.5);
  } else if (c.orbit) {
    const O = [HOLLOW[0] + (c.oc?.[0] ?? 0) * K, HOLLOW[1] + (c.oc?.[1] ?? 0) * K];
    const pol = (q) => [Math.atan2(q[1] - O[1], q[0] - O[0]), Math.hypot(q[0] - O[0], q[1] - O[1])];
    const [a0, r0] = pol(src.M);
    let [a1, r1] = pol(dst.M);
    if (c.orbit > 0) while (a1 < a0) a1 += 2 * Math.PI;
    else while (a1 > a0) a1 -= 2 * Math.PI;
    pl.orb = { O, a0, r0, a1, r1 };
    pl.dH = nearA(dst.H - src.H - (a1 - a0), 0);
  }
  plans.set(i, pl);
  return pl;
}

function transit(pIn, logo, target, i) {
  const p = clamp(pIn) * TR.clock;
  const pl = plan(i, logo, target);
  const c = pl.c;
  const [f0, f1] = c.win;
  if (p <= f0) return logo;
  if (pl.dot && p >= f1) {
    // condense: the hold's own fire run backwards — through the break fast,
    // then slowly into the dots, landing fat (the hold's snap-back)
    const [b0, b1] = c.condense;
    if (p >= b1) return target;
    const f = TR.fA * (1 - smooth(b0, b1, p)) ** 2.2;
    const ni = -0.4 * Math.sin(Math.PI * smooth(b0 + (b1 - b0) * 0.45, b1, p));
    return (/^dot/.test(pl.role) ? waveDot(pl.side, f, ni) : wavePiece(pl.side, f, ni)).map(toLogo);
  }
  if (c.seed && p >= f1 && p < f1 + 0.03) return G.headGrow(smooth(f1, f1 + 0.03, p)).map(toLogo);
  if (p >= f1) return target;
  const u = clamp((p - f0) / (f1 - f0));
  if (c.seed) {
    // the logo's heart condenses to a seed and blooms into the ball (+ neck)
    if (!pl.bloom) pl.bloom = align(logo, resampleClosed(G.outer.map(toLogo), logo.length));
    const w = smooth(0.2, 0.8, u);
    const k = 1 - c.seed * Math.sin(Math.PI * smooth(0, 1, u)) ** 1.2;
    const c0 = centroid(logo);
    const c1 = centroid(pl.bloom);
    const ee = easeIO(u);
    const cc = [mix(c0[0], c1[0], ee), mix(c0[1], c1[1], ee)];
    return logo.map((q, j) => [cc[0] + mix(q[0] - c0[0], pl.bloom[j][0] - c1[0], w) * k, cc[1] + mix(q[1] - c0[1], pl.bloom[j][1] - c1[1], w) * k]);
  }
  const e = easeIO(u);
  // brush space: exact logo crescent → canonical → canonical target → exact target
  const pm = pl.dot ? smooth(0.03, 0.45, u) : 0; // right-nest pair merge
  let fa = mixForm(pl.src, pl.srcC, smooth(0, 0.3, u));
  if (pm > 0) fa = mixForm(fa, pl.pairC, pm);
  const fb = mixForm(pl.dstC, pl.dst, c.orbit ? smooth(TR.strokeLand[0], TR.strokeLand[1], p) : smooth(0.45, 0.95, u));
  let f = mixForm(fa, fb, pl.dot ? smooth(0.05, 0.6, u) : smooth(0.08, 0.85, u));
  if (pl.dot) {
    // the waves shorten early but keep their weight until late: chunky ")" in the air, never hairlines
    const tw = smooth(0.45, 0.97, u);
    f = { ...f, Lam: mix(fa.Lam, fb.Lam, smooth(0, 0.45, u)), wl: fa.wl.map((v, j) => mix(v, fb.wl[j], tw)), wr: fa.wr.map((v, j) => mix(v, fb.wr[j], tw)) };
  }
  // tips forced to true points while in flight
  const gam = 0.5 * (1 - smooth(0.6, 0.95, u)) * smooth(0, 0.15, u);
  if (gam > 0) {
    const env = (j) => Math.sin((Math.PI * j) / (NS - 1)) ** gam;
    f = { ...f, wl: f.wl.map((w, j) => w * env(j)), wr: f.wr.map((w, j) => w * env(j)) };
  }
  let M;
  let H;
  let r;
  let wc;
  if (pl.rad) {
    // concentric arc about the speaker: split first (upper pair up, lower pair
    // down), pairs merge, then close in on the shockwave's radius
    const o = pl.rad;
    const ea = 1 - (1 - u) ** 2.5;
    const a = mix(mix(o.a0, o.a1, ea), mix(o.aP, o.a1, ea), pm);
    r = mix(o.r0, o.rp, pm) + (o.r1 - o.rp) * smooth(0.2, 1, u);
    M = [BALL[0] + r * Math.cos(a), BALL[1] + r * Math.sin(a)];
    H = a + Math.PI / 2 + mix(mix(o.h0, o.hP, pm), o.h1, e);
    wc = smooth(0.25, 0.6, u) * (1 - smooth(0.75, 1, u));
  } else {
    // vortex about the curl's hollow: tighten the nest, then swing round
    const o = pl.orb;
    const at = smooth(c.turn[0], c.turn[1], u);
    const a = mix(o.a0, o.a1, at);
    const rn = c.nest * K;
    r = o.r0 + (rn - o.r0) * smooth(0, 0.42, u) + (o.r1 - rn) * smooth(c.close ?? c.turn[0] + 0.15, 0.95, u);
    M = [o.O[0] + r * Math.cos(a), o.O[1] + r * Math.sin(a)];
    H = pl.src.H + (a - o.a0) + pl.dH * at;
    wc = smooth(0, 0.22, u) * (1 - smooth(0.62, 0.95, u));
    // no arc wraps more than its span (its tips can't curl into a neighbour) or leaves the frame
    const span = Math.min(rad(c.span ?? 140), 2 * Math.asin(Math.min(1, 200 / r)));
    f = { ...f, Lam: mix(f.Lam, Math.min(f.Lam, r * span), wc) };
  }
  // mid-flight every arc turns with its circle (Lam / r): nested arcs can never cross
  if (wc > 0) {
    const tc = f.Lam / (NS - 1) / r;
    f = { ...f, tau: f.tau.map((v) => mix(v, tc, wc)) };
  }
  const dip = 1 - (c.dip ?? 0) * Math.sin(Math.PI * u);
  if (dip !== 1) f = { ...f, Lam: f.Lam * dip, wl: f.wl.map((w) => w * dip), wr: f.wr.map((w) => w * dip) };
  let pts = outlineSafe(f, M, H);
  // leave the exact logo, land on the exact target
  const a = 1 - smooth(0, 0.14, u);
  if (a > 0) pts = pts.map((q, j) => [mix(q[0], pl.logoA[j][0], a), mix(q[1], pl.logoA[j][1], a)]);
  if (!pl.dot) {
    const b = smooth(TR.strokeLand[0] + 0.02, TR.strokeLand[1], p);
    if (b > 0) pts = pts.map((q, j) => [mix(q[0], pl.endT[j][0], b), mix(q[1], pl.endT[j][1], b)]);
  }
  return pts;
}

export default {
  build,
  pieces: () => build(),
  poses: () => Object.entries(POSES).map(([label, q]) => ({ label, pieces: build(q) })),
  transit,
};
export { G, K, toLogo, waveDot, wavePiece, ROLE, P, HOLLOW, BALL, plans as PLANS };
