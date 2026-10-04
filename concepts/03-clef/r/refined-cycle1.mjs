// Brush bass clef (refined) — one swelled brush stroke (ball, curl, long
// tapering tail) plus two dots, drawn in the logo's brush language.
//
// Geometry
//  - The curl is a curvature-integrated (G2) centreline. Its width follows a
//    calligraphic rhythm: the neck pinches off the ball and swells up the
//    rise, thins over the top, swells hard into the down-stroke, then tapers
//    to a point using the logo crescents' own measured taper (exponential
//    decay into a blunt point).
//  - Ball + neck are one teardrop: the disc and the neck stroke are unioned
//    and morphologically closed (dilate r, erode r) so the concave crease gets
//    a true fillet while convex edges stay exactly as drawn (no smin bulge).
//  - The stroke is cut into five crescents with overlapping pointed seams, so
//    at rest it is one seamless stroke and in flight every piece is a crisp
//    pointed crescent.
//
// Motion (both driven parametrically, never by tweening pose outlines)
//  - holdPoint(meta, x, y, q): the per-point map a runtime point() hook runs.
//    Whole-glyph squash & stretch + lean about a low pivot; the ball punches
//    but stays round; the dots get blown out by the kick and recoil; the tail
//    flings and rings like a plucked bass string (anchored at the descent).
//  - transit(p, …): a clockwise vortex. Each logo crescent orbits the curl's
//    hollow, turning with its orbit and retracting along its length (keeping
//    its weight), and docks into its slot in drawing order: ball, rise, arch,
//    down-stroke, lower down-stroke, tail; the two innermost arcs shoot through
//    the hollow last and ball up into the dots.
import { align, resampleClosed, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

// ---------------------------------------------------------------- parameters
const P = {
  headR: 0.54, // ball radius (staff spaces)
  phi: 195, // where the neck's outer edge leaves the ball (deg, screen cw, 180 = left)
  w0: 0.42, // neck width where it leaves the ball
  // [length, k0, k1]: curvature (deg per staff space) eases k0 → k1 over each run
  curve: [
    [0.9, 18, 55],
    [1.5, 55, 48],
    [1.6, 48, 28],
    [1.6, 28, 22],
    [1.75, 20, 32], // lift-off: the tail flicks up at the very end
  ],
  // width knots [s, w] up to the heaviest point; the tail taper is appended
  width: [
    [0, 0.36], // starts inside the ball; both edges cross its rim and get filleted
    [0.9, 0.27], // the neck tapers off the ball like a teardrop…
    [1.6, 0.18], // …to its lightest over the top
    [2.5, 0.42],
    [3.45, 0.6],
    [3.85, 0.62], // heaviest: the down-stroke
  ],
  capK: 2.2, // tip cap length, in half end-widths
  capPow: 0.6,
  taper: 1.7, // logo taper: w = wmax · exp(-taper · d²/(d+0.15)), ending in a round brush-lift cap
  // bias: the swell grows on the outside of the curl so the inside stays round
  bias: [
    [0, 0],
    [1.75, 0],
    [3.15, -0.35],
    [4.55, -0.25],
    [5.95, 0],
    [7.35, 0],
  ],
  cuts: [1.15, 2.1, 3.15, 4.2, 5.3], // head | rise | arch | descent | lower descent | tail
  seam: 0.33, // length of each pointed seam overlap (staff spaces)
  fillet: 0.3, // ball/neck crease fillet radius
  dot: { x: 3.05, y: 0.5, r: 0.27 }, // 1.3× the classic dot, a little further out
  dotLean: { amt: 0.3, aim: true }, // soft teardrop dots, leaning back toward the curl (flung out of it)
  entry: null,
  Y: [36, 559], // rest pose spans this height in logo space
  hollow: [0.9, 0.25], // centre of the curl's hollow (raw staff spaces)
};
Object.assign(P, globalThis.CLEF_OPTS ?? {});

// ------------------------------------------------------------------- helpers
const rad = (d) => (d * Math.PI) / 180;
const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t));
const smooth = (a, b, t) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const mix = (a, b, t) => a + (b - a) * t;
const centroid = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
const rotAbout = (pts, c, deg) => {
  const cs = Math.cos(rad(deg));
  const sn = Math.sin(rad(deg));
  return pts.map(([x, y]) => [c[0] + (x - c[0]) * cs - (y - c[1]) * sn, c[1] + (x - c[0]) * sn + (y - c[1]) * cs]);
};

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

/**
 * Cut one stroke (width W(s), bias B(s), s = arc length) into crescents. Each
 * is drawn at the stroke's width and tapers to a point only inside its
 * neighbour's full-width zone, so the union is the exact stroke.
 */
function cutStroke(centre, W, B, ranges, seam) {
  const dense = resampleOpen(centre, 4000);
  const L = cumLen(dense).at(-1);
  return ranges.map(([a, b], k) => {
    const first = k === 0;
    const last = k === ranges.length - 1;
    const a2 = first ? a : Math.max(0, a - seam);
    const b2 = last ? b : Math.min(L, b + seam);
    const i0 = Math.round((a2 / L) * 3999);
    const i1 = Math.round((b2 / L) * 3999);
    const path = resampleOpen(dense.slice(i0, i1 + 1), 260);
    const g = (u) => a2 + (b2 - a2) * u;
    return brushBias(
      path,
      (u) => {
        const s = g(u);
        let f = 1;
        // cosine taper: zero slope at the joint, pointed at the tip
        if (!first && s < a) f = Math.min(f, Math.cos((Math.PI / 2) * Math.min(1, (a - s) / seam)) ** 0.8);
        if (!last && s > b) f = Math.min(f, Math.cos((Math.PI / 2) * Math.min(1, (s - b) / seam)) ** 0.8);
        return W(clamp(s, 0, L)) * Math.max(0, f);
      },
      (u) => B(clamp(g(u), 0, L))
    );
  });
}

const disc = (c, r, n = 180) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * 2 * Math.PI), c[1] + r * Math.sin((i / n) * 2 * Math.PI)]);

// ---- signed distance fields + marching squares (for true fillets) ----------
function sdPoly(px, py, poly) {
  let d = Infinity;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0];
    const ay = poly[j][1];
    const bx = poly[i][0];
    const by = poly[i][1];
    const ex = bx - ax;
    const ey = by - ay;
    const wx = px - ax;
    const wy = py - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1));
    const dx = wx - ex * t;
    const dy = wy - ey * t;
    d = Math.min(d, dx * dx + dy * dy);
    if (ay > py !== by > py && px < ax + ((py - ay) * (bx - ax)) / (by - ay)) inside = !inside;
  }
  return (inside ? -1 : 1) * Math.sqrt(d);
}

function isoLoops(f, nx, ny, x0, y0, h) {
  const pts = new Map();
  const adj = new Map();
  const P_ = (i, j, d) => {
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
      const v0 = f[i + j * nx];
      const v1 = f[i + 1 + j * nx];
      const v2 = f[i + 1 + (j + 1) * nx];
      const v3 = f[i + (j + 1) * nx];
      const s0 = v0 < 0;
      const s1 = v1 < 0;
      const s2 = v2 < 0;
      const s3 = v3 < 0;
      const T = s0 !== s1 ? P_(i, j, 0) : -1;
      const R = s1 !== s2 ? P_(i + 1, j, 1) : -1;
      const B = s2 !== s3 ? P_(i, j + 1, 0) : -1;
      const L = s3 !== s0 ? P_(i, j, 1) : -1;
      const es = [T, R, B, L].filter((e) => e >= 0);
      if (es.length === 2) link(es[0], es[1]);
      else if (es.length === 4) {
        if ((v0 + v1 + v2 + v3) / 4 < 0 === s0) {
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

const area = (pts) => Math.abs(pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) / 2);
const largest = (loops) => loops.reduce((a, b) => (area(b) > area(a) ? b : a));

/** Iso-contour sdf = level over a box, as one closed outline. */
function outlineOf(sdf, box, h, level = 0) {
  const pad = 6 * h + Math.abs(level);
  const x0 = box[0] - pad;
  const y0 = box[2] - pad;
  const nx = Math.ceil((box[1] - box[0] + 2 * pad) / h) + 1;
  const ny = Math.ceil((box[3] - box[2] + 2 * pad) / h) + 1;
  const f = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[i + j * nx] = sdf(x0 + i * h, y0 + j * h) - level;
  return largest(isoLoops(f, nx, ny, x0, y0, h));
}

const boxOf = (pts) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
};

/** Union of shapes (given as SDFs), morphologically closed by r: fillets creases only. */
function closedUnion(sdfs, box, r, h) {
  const sdf = (x, y) => Math.min(...sdfs.map((f) => f(x, y)));
  const dil = resampleClosed(outlineOf(sdf, box, h, r), 700);
  return outlineOf((x, y) => sdPoly(x, y, dil), boxOf(dil), h, -r);
}

/**
 * Dot: a disc; or a brush teardrop (classic teardrop curve, mild point along
 * `lean.ang`); or a "moon" — a full disc with a gentle concave bite facing
 * `lean.ang`, a fat cousin of the logo's crescents. Area-matched to the disc.
 */
function dotShape(c, r, lean) {
  if (!lean || !lean.amt) return disc(c, r);
  const a = rad(lean.ang);
  let loc;
  if (lean.style === "moon") {
    const bite = lean.amt; // bite depth as a fraction of r
    const r2 = 1.8 * r;
    const off = r + r2 - bite * r;
    const sd = (x, y) => Math.max(Math.hypot(x, y) - r, r2 - Math.hypot(x - off, y));
    loc = closedUnion([sd], [-r, r, -r, r], (lean.round ?? 0.12) * r, r / 90);
  } else {
    const m = lean.amt; // teardrop sharpness
    loc = Array.from({ length: 240 }, (_, i) => {
      const t = (i / 240) * 2 * Math.PI;
      return [r * Math.cos(t), r * Math.sin(t) * Math.abs(Math.sin(t / 2)) ** m];
    });
  }
  const s = Math.sqrt((Math.PI * r * r) / area(loc));
  const cc = centroid(loc);
  return loc.map(([u, v]) => {
    const x = (u - cc[0]) * s;
    const y = (v - cc[1]) * s;
    return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
  });
}

function convexHull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up = [];
  for (const q of p.reverse()) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

// ------------------------------------------------------------------ geometry
function geometry() {
  const start = [(P.headR - P.w0 / 2) * Math.cos(rad(P.phi)), (P.headR - P.w0 / 2) * Math.sin(rad(P.phi))];
  const centre = curvatureCurve(start, P.phi + 90 - 360, P.curve, 0.004);
  const L = cumLen(centre).at(-1);

  // width: calligraphic knots, then the logo's taper from the heaviest point
  const [sMax, wMax] = P.width.at(-1);
  // like the logo's crescents, the tail does not end in a hairline: it decays
  // to ~quarter weight and lifts off in a round cap
  const decay = (d) => wMax * Math.exp((-P.taper * d * d) / (d + 0.15));
  const capLen = (P.capK * decay(1)) / 2 / (L - sMax); // soft bullet cap, as a fraction of the taper
  const cap0 = 1 - capLen;
  const tailW = (d) => (d <= cap0 ? decay(d) : decay(cap0) * Math.max(0, Math.cos((Math.PI / 2) * ((d - cap0) / capLen))) ** P.capPow);
  const tail = [0.08, 0.18, 0.3, 0.42, 0.55, 0.68, 0.8, 0.9, cap0 - 0.02, cap0, cap0 + capLen * 0.5, cap0 + capLen * 0.8, cap0 + capLen * 0.95, 1].map((d) => [
    sMax + d * (L - sMax),
    tailW(d),
  ]);
  const W = pchip([...P.width, ...tail]);
  const B = pchip(P.bias.map(([s, b]) => [Math.min(s, L), b]));

  const c = P.cuts;
  const ranges = [[0, c[0]], [c[0], c[1]], [c[1], c[2]], [c[2], c[3]], [c[3], c[4]], [c[4], L]];
  const [neck, rise, arch, descU, descL, tailSeg] = cutStroke(centre, W, B, ranges, P.seam);

  // ball + neck: one filleted teardrop
  const R = P.headR;
  // the ball: a pressed brush dab, a touch fuller where the brush bore down
  const egg = P.egg ?? { e: 0, ang: 0 };
  const ballSd = (x, y) => Math.hypot(x, y) - R * (1 + egg.e * Math.cos(Math.atan2(y, x) - rad(egg.ang)));
  const shapes = [ballSd, (x, y) => sdPoly(x, y, neck)];
  if (P.entry) {
    // optional brush entry: a short pointed touch-down swept into the ball
    const e = P.entry;
    const a0 = rad(e.ang);
    const pathE = Array.from({ length: 60 }, (_, i) => {
      const t = i / 59;
      const rr = mix(R + e.len, R * 0.35, t);
      const aa = a0 + rad(e.sweep ?? 40) * t;
      return [rr * Math.cos(aa), rr * Math.sin(aa)];
    });
    const touch = brushBias(pathE, (u) => e.w * Math.sin((Math.PI / 2) * u) ** 0.9, () => 0);
    shapes.push((x, y) => sdPoly(x, y, touch));
  }
  const nb = boxOf([...neck, ...disc([0, 0], R + (P.entry?.len ?? 0))]);
  const head = closedUnion(shapes, nb, P.fillet, 0.006);

  const d = P.dot;
  // each dot leans back toward the curl's hollow, as if flung out of it
  const aim = (c) => (P.dotLean?.aim ? (Math.atan2(P.hollow[1] - c[1], P.hollow[0] - c[0]) * 180) / Math.PI : P.dotLean?.ang ?? 0);
  const dotHi = dotShape([d.x, -d.y], d.r, P.dotLean && { ...P.dotLean, ang: aim([d.x, -d.y]) });
  const dotLo = dotShape([d.x, d.y], d.r, P.dotLean && { ...P.dotLean, ang: aim([d.x, d.y]) });

  // tail anchor: where the tail crescent is at full width (wobble pivots here)
  const at = (s) => centre[Math.min(centre.length - 1, Math.round((s / L) * (centre.length - 1)))];
  return {
    head, rise, arch, descU, descL, tail: tailSeg, dotHi, dotLo,
    ball: [0, 0], R, dHi: [d.x, -d.y], dLo: [d.x, d.y], dr: d.r,
    tailA: at(c[4]), tailE: centre.at(-1), tailMid: at((c[4] + L) / 2),
    centre, L,
  };
}

// fit the rest pose into logo space: height P.Y, bbox centred on CX
const G = geometry();
const RAW = [G.head, G.rise, G.arch, G.descU, G.descL, G.tail, G.dotHi, G.dotLo];
const bb = boxOf(RAW.flat());
const K = (P.Y[1] - P.Y[0]) / (bb[3] - bb[2]);
const OFF = [CX - ((bb[0] + bb[1]) / 2) * K, (P.Y[0] + P.Y[1]) / 2 - ((bb[2] + bb[3]) / 2) * K];
const toLogo = ([x, y]) => [OFF[0] + x * K, OFF[1] + y * K];
const toLogoAll = (pts) => pts.map(toLogo);
export const STAFF = K; // one staff space in logo units

const ball = toLogo(G.ball);
const dHi = toLogo(G.dHi);
const dLo = toLogo(G.dLo);
const tailA = toLogo(G.tailA);
const tailE = toLogo(G.tailE);
const HOLLOW = toLogo(P.hollow);
// tail frame: unit along the chord, unit normal pointing out of the curl (down-right)
const tailLen = Math.hypot(tailE[0] - tailA[0], tailE[1] - tailA[1]);
const tDir = [(tailE[0] - tailA[0]) / tailLen, (tailE[1] - tailA[1]) / tailLen];
const tNor = [-tDir[1], tDir[0]]; // (chord heads down-left → normal points down-right... checked below)
const tMid = toLogo(G.tailMid);
const outward = (tMid[0] - HOLLOW[0]) * tNor[0] + (tMid[1] - HOLLOW[1]) * tNor[1] > 0 ? 1 : -1;
const TN = [tNor[0] * outward, tNor[1] * outward];

// Logo order [L0, R0, L1, R1, L2, R2, L3, R3]. Every move is clockwise round
// the hollow: the "(" arcs roll up over the top, the ")" arcs pour down the
// right side into the tail, the two innermost arcs become the dots.
const ROLES = [
  ["arch", G.arch], // L0 → over the top (longest arc → long arch)
  ["tail", G.tail], // R0 → tail (longest arc → long tail)
  ["rise", G.rise], // L1 → rise
  ["descL", G.descL], // R1 → lower down-stroke
  ["head", G.head], // L2 → ball + neck
  ["descU", G.descU], // R2 → upper down-stroke
  ["dotHi", G.dotHi], // L3 → upper dot (shoots through the hollow)
  ["dotLo", G.dotLo], // R3 → lower dot
];
const ORDER = { head: 0, rise: 1, arch: 2, descU: 3, descL: 4, tail: 5, dotHi: 6, dotLo: 7 };

const REST = ROLES.map(([role, pts]) => {
  const outline = toLogoAll(pts);
  const c = role === "head" ? ball : role === "dotHi" ? dHi : role === "dotLo" ? dLo : centroid(outline);
  return { outline, origin: c, meta: { role, c, order: ORDER[role] } };
});

// ------------------------------------------------------------- hold motion
// One kick = anticipate (inhale) → BOOM (squash, ball punch, dots blown out,
// tail flung) → rebound (stretch past rest, dots/tail swing back) → settle.
const PIVOT = [CX, CY + 70]; // squash about a low pivot: the glyph thumps down into it
const BALL_R = G.R * K;

/** Parameters at time t (s) for a 120 bpm kick, as a runtime frame() would compute them. */
export function hold(t, bpm = 120) {
  const period = 60 / bpm;
  const tau = t % period; // since the kick
  const pre = period - tau; // until the next kick
  const hit = (1 - Math.exp(-tau / 0.014)) * Math.exp(-tau / 0.12) * Math.cos(2 * Math.PI * 3 * tau); // punch, rings once
  const coil = Math.exp(-pre / 0.07); // inhale just before the kick
  const pluck = (1 - Math.exp(-tau / 0.02)) * Math.exp(-tau / 0.32) * Math.cos(2 * Math.PI * 4 * tau); // the string rings longer
  return {
    sy: 1 - 0.15 * hit + 0.035 * coil,
    tilt: 2.5 * hit - 3 * coil,
    lift: 12 * hit - 8 * coil,
    head: 1 + 0.18 * Math.max(0, hit) - 0.06 * coil,
    dots: hit - 0.35 * coil,
    tail: pluck - 0.7 * coil,
  };
}

/**
 * Live position of a static target point (x, y) — exactly what a runtime
 * point() hook does. Ball and dots stay round under squash; the neck blends
 * from the ball's rigid motion into the stroke's squash.
 */
export function holdPoint(meta, x, y, q = {}) {
  const sy = q.sy ?? 1;
  const sx = sy ** -0.7;
  const a = rad(q.tilt ?? 0);
  const cs = Math.cos(a);
  const sn = Math.sin(a);
  const lift = q.lift ?? 0;
  const g = Math.sqrt(sx * sy);
  const A = (px, py) => {
    const u = (px - PIVOT[0]) * sx;
    const v = (py - PIVOT[1]) * sy;
    return [PIVOT[0] + u * cs - v * sn, PIVOT[1] + u * sn + v * cs + lift];
  };
  const rigid = (c, k, px, py) => {
    const cc = A(c[0], c[1]);
    const u = (px - c[0]) * g * k;
    const v = (py - c[1]) * g * k;
    return [cc[0] + u * cs - v * sn, cc[1] + u * sn + v * cs];
  };
  const role = meta.role;
  if (role === "head") {
    const d = Math.hypot(x - ball[0], y - ball[1]);
    const w = smooth(BALL_R * 0.95, BALL_R * 1.7, d);
    const r = rigid(ball, q.head ?? 1, x, y);
    const f = A(x, y);
    return [mix(r[0], f[0], w), mix(r[1], f[1], w)];
  }
  if (role === "dotHi" || role === "dotLo") {
    const k = q.dots ?? 0;
    const up = role === "dotHi" ? -1 : 1;
    // blown out and apart on the kick; drawn in toward the curl on the inhale
    const c = [meta.c[0] + k * 0.42 * K, meta.c[1] + up * k * 0.3 * K];
    const grow = 1 + 0.2 * Math.max(0, k) - 0.08 * Math.max(0, -k);
    const r = rigid(meta.c, grow, x, y);
    const shift = A(c[0], c[1]);
    const base = A(meta.c[0], meta.c[1]);
    return [r[0] + shift[0] - base[0], r[1] + shift[1] - base[1]];
  }
  if (role === "tail" && q.tail) {
    // cantilever: pinned where the tail leaves the down-stroke, free at the tip
    const u = ((x - tailA[0]) * tDir[0] + (y - tailA[1]) * tDir[1]) / tailLen;
    const w = smooth(0.06, 1.05, u) ** 1.5;
    const amp = q.tail * 0.42 * K * w;
    return A(x + TN[0] * amp, y + TN[1] * amp);
  }
  return A(x, y);
}

export function build(q = {}) {
  return REST.map((p) => ({ ...p, outline: p.outline.map(([x, y]) => holdPoint(p.meta, x, y, q)) }));
}

// ------------------------------------------------------------------ transit
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
// local window [start, end] of global progress for each piece, in drawing order
const WIN = {
  head: [0.0, 0.46],
  rise: [0.03, 0.53],
  arch: [0.06, 0.6],
  descU: [0.09, 0.66],
  descL: [0.12, 0.72],
  tail: [0.15, 0.8],
  dotHi: [0.4, 0.92],
  dotLo: [0.46, 1.0],
};

/** Best rotation + per-axis scale (in the crescent's own frame) taking the logo crescent onto the target. */
function fitCrescent(logo, target) {
  const cl = centroid(logo);
  const ct = centroid(target);
  const L0 = logo.map(([x, y]) => [x - cl[0], y - cl[1]]);
  const T0 = target.map(([x, y]) => [x - ct[0], y - ct[1]]);
  const rms = (pts) => Math.sqrt(pts.reduce((a, p) => a + p[0] ** 2 + p[1] ** 2, 0) / pts.length);
  let best = { err: Infinity };
  for (let th = -180; th < 180; th += 3) {
    // target turned back into the logo crescent's frame
    const Tb = rotAbout(T0, [0, 0], -th);
    let sx = rms(Tb) / rms(L0);
    let sy = sx;
    let al;
    for (let it = 0; it < 3; it++) {
      al = align(L0.map(([x, y]) => [x * sx, y * sy]), Tb);
      let nx = 0, dx = 0, ny = 0, dy = 0;
      L0.forEach(([x, y], k) => {
        nx += x * al[k][0];
        dx += x * x;
        ny += y * al[k][1];
        dy += y * y;
      });
      sx = Math.max(0.05, nx / dx);
      sy = Math.max(0.05, ny / dy);
    }
    const err = L0.reduce((a, [x, y], k) => a + (x * sx - al[k][0]) ** 2 + (y * sy - al[k][1]) ** 2, 0);
    if (err < best.err) best = { err, th, sx, sy };
  }
  // the target, indexed to match the fitted crescent point for point
  const fitted = rotAbout(L0.map(([x, y]) => [x * best.sx + ct[0], y * best.sy + ct[1]]), ct, best.th);
  return { ...best, cl, ct, aligned: align(fitted, target) };
}

const FIT = new Map();
const angOf = (c) => Math.atan2(c[1] - HOLLOW[1], c[0] - HOLLOW[0]);

function transit(p, logo, target, i) {
  const role = REST[i].meta.role;
  if (!FIT.has(i)) FIT.set(i, fitCrescent(logo, target));
  const F = FIT.get(i);
  const [w0, w1] = WIN[role];
  const u = clamp((p - w0) / (w1 - w0));
  const dot = role === "dotHi" || role === "dotLo";

  // orbit: radius closes in early, the angle sweeps clockwise in the middle
  const a0 = angOf(F.cl);
  let a1 = angOf(F.ct);
  while (a1 < a0 - 0.15) a1 += 2 * Math.PI; // clockwise (tiny back-steps allowed)
  const r0 = Math.hypot(F.cl[0] - HOLLOW[0], F.cl[1] - HOLLOW[1]);
  const r1 = Math.hypot(F.ct[0] - HOLLOW[0], F.ct[1] - HOLLOW[1]);
  const ea = ease(u);
  const er = easeOut(clamp(u * 1.15));
  const c = dot
    ? [mix(F.cl[0], F.ct[0], ea), mix(F.cl[1], F.ct[1], ea)] // straight through the hollow
    : [HOLLOW[0] + mix(r0, r1, er) * Math.cos(mix(a0, a1, ea)), HOLLOW[1] + mix(r0, r1, er) * Math.sin(mix(a0, a1, ea))];

  // rigid crescent: retracts along its length (keeps its weight), turns with the orbit
  const es = easeOut(clamp(u * 1.1));
  const sx = mix(1, F.sx, es);
  const sy = mix(1, F.sy, es);
  const th = F.th * ea;
  const local = logo.map(([x, y]) => [(x - F.cl[0]) * sx, (y - F.cl[1]) * sy]);
  const rigid = rotAbout(local, [0, 0], th).map(([x, y]) => [x + c[0], y + c[1]]);
  // shape correction, carried in the crescent's frame, fades in on the approach
  const fitEnd = rotAbout(logo.map(([x, y]) => [(x - F.cl[0]) * F.sx, (y - F.cl[1]) * F.sy]), [0, 0], F.th);
  const b = smooth(dot ? 0.35 : 0.45, 1, u);
  return rigid.map(([x, y], k) => {
    const dx = F.aligned[k][0] - F.ct[0] - fitEnd[k][0];
    const dy = F.aligned[k][1] - F.ct[1] - fitEnd[k][1];
    const [rx, ry] = rotAbout([[dx, dy]], [0, 0], th - F.th)[0];
    return [x + rx * b, y + ry * b];
  });
}

export const POSES = {
  rest: {},
  anticipate: { sy: 1.035, tilt: -3, lift: -8, head: 0.94, dots: -0.35, tail: -0.7 },
  kick: { sy: 0.85, tilt: 2.5, lift: 12, head: 1.18, dots: 1, tail: 1 },
  rebound: { sy: 1.03, tilt: -1.5, lift: -5, head: 0.97, dots: -0.3, tail: -0.6 },
};

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build(POSES.rest) },
    { label: "anticipate · inhale", pieces: build(POSES.anticipate) },
    { label: "kick · boom", pieces: build(POSES.kick) },
    { label: "rebound · ring", pieces: build(POSES.rebound) },
  ],
  transit,
};
