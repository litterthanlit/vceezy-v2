// Brush bass clef (refined) — one swelled brush stroke (ball, curl, tapering
// tail) plus two dots, in the logo's brush language.
//
// Geometry
//  - The curl is a curvature-integrated (G2) centreline fitted to classic clef
//    proportions. Its width is calligraphic: the neck flares into the ball like
//    a teardrop, thins to its lightest over the top, swells hard into the
//    down-stroke (the swell grows on the outside so the inner edge stays
//    round), then decays with the logo crescents' own measured taper and lifts
//    off in a soft bullet tip, like the logo's tips (never a hairline).
//  - Ball + neck are one teardrop: disc ∪ neck, morphologically closed (dilate
//    r, erode r) so both creases get true fillets while every convex edge
//    stays exactly as drawn.
//  - Dots are soft brush teardrops (1.3× the classic dot), each leaning back
//    toward the curl's hollow as if flung out of it.
//  - The stroke is cut into crescents with overlapping pointed seams: one
//    seamless stroke at rest, crisp pointed crescents in flight.
//
// Motion — both parametric, never by tweening pose outlines
//  - holdPoint(meta, x, y, q) is the per-point map a runtime point() hook runs
//    (see hold(t) for the 120 bpm drive): whole-glyph squash & stretch and lean
//    about a low pivot, the ball punches but stays round, the dots are blown
//    out by the kick and recoil, the tail flings and rings like a plucked
//    string (pinned where it leaves the down-stroke).
//  - transit(): the whole logo turns clockwise and the clef is written in
//    drawing order. Every in-flight piece is rebuilt in brush space (length,
//    turning, widths), so it stays a crisp full-weight crescent in every frame
//    — no claws, slivers or blobs. The left inner "(" pair turns up as one
//    nested wheel (rigid, so it never touches itself) and is written onto the
//    top of the curl by a pen that slides each crescent along the path; the
//    big outer "(" rolls in behind them as the ball; the right ")" arcs shear
//    down in a spiral into the lower stroke and tail, the next one closes into
//    the down-stroke, and the logo's heart is flung out of the hollow as the
//    upper dot while the outermost ")" condenses into the lower one. Paths
//    never cross and nothing leaves the frame.
//    Runtime note: a target piece's points should be aligned to its crescent
//    as rebuilt here (blend() hook), not to the raw logo outline.
import { align, resampleClosed, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

// ---------------------------------------------------------------- parameters
const P = {
  headR: 0.54, // ball radius (staff spaces)
  phi: 195, // where the neck leaves the ball (deg, screen cw, 180 = left)
  w0: 0.36, // = the neck's start width: its outer edge starts exactly on the ball's rim, tangent
  // [length, k0, k1]: curvature (deg per staff space) eases k0 → k1 over each run
  curve: [
    [0.9, 18, 55],
    [1.5, 55, 48],
    [1.6, 48, 28],
    [1.6, 28, 22],
    [1.75, 20, 32], // lift-off: the tail flicks up at the very end
  ],
  // width knots [s, w] up to the heaviest point; the logo taper is appended
  width: [
    [0, 0.36], // starts inside the ball; both edges cross its rim and get filleted
    [0.9, 0.27], // the neck tapers off the ball like a teardrop…
    [1.6, 0.18], // …to its lightest over the top
    [2.5, 0.42],
    [3.45, 0.6],
    [3.85, 0.62], // heaviest: the down-stroke
  ],
  taper: 1.7, // logo taper: w = wmax · exp(-taper · d²/(d+0.15))
  capK: 3.2, // tip cap length, in half end-widths (long enough to survive 128-pt resampling)
  capPow: 0.75,
  // bias: the swell grows on the outside of the curl so the inside stays round
  bias: [
    [0, 0],
    [1.75, 0],
    [3.15, -0.35],
    [4.55, -0.25],
    [5.95, 0],
    [7.35, 0],
  ],
  cuts: [1.15, 2.1, 3.15, 4.2, 5.3], // head | top | shoulder | descent | lower | tail
  seam: 0.33, // length of each pointed seam overlap (staff spaces)
  fillet: 0.3, // ball/neck crease fillet radius
  dot: { x: 3.12, y: 0.5, r: 0.27 }, // 1.3× the classic dot, a little further out
  dotTear: 0.3, // teardrop sharpness of the dots
  Y: [36, 559], // rest pose spans this height in logo space
  hollow: [0.9, 0.25], // centre of the curl's hollow (raw staff spaces)
};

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

/** Brush teardrop dot (classic teardrop curve), its soft point along `ang`, area-matched to a disc of radius r. */
function dotShape(c, r, sharp, ang) {
  if (!sharp) return disc(c, r);
  const loc = Array.from({ length: 240 }, (_, i) => {
    const t = (i / 240) * 2 * Math.PI;
    return [r * Math.cos(t), r * Math.sin(t) * Math.abs(Math.sin(t / 2)) ** sharp];
  });
  const k = Math.sqrt((Math.PI * r * r) / area(loc));
  const cc = centroid(loc);
  const a = rad(ang);
  return loc.map(([u, v]) => {
    const x = (u - cc[0]) * k;
    const y = (v - cc[1]) * k;
    return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
  });
}

// ------------------------------------------------------------------ geometry
function geometry() {
  const start = [(P.headR - P.w0 / 2) * Math.cos(rad(P.phi)), (P.headR - P.w0 / 2) * Math.sin(rad(P.phi))];
  const th0 = P.phi + 90 - 360;
  const main = curvatureCurve(start, th0, P.curve, 0.004);
  const L = cumLen(main).at(-1);
  // straight lead-in behind the start (inside the ball) so pieces can slide back past s = 0
  const EXT = 2;
  const dir = [Math.cos(rad(th0)), Math.sin(rad(th0))];
  const lead = Array.from({ length: 400 }, (_, i) => [start[0] - dir[0] * EXT * (1 - i / 400), start[1] - dir[1] * EXT * (1 - i / 400)]);
  const N = 12000;
  const path = resampleOpen([...lead, ...main], N);
  const step = (L + EXT) / (N - 1);
  const idx = (s) => clamp(Math.round((s + EXT) / step), 0, N - 1);
  const sub = (sa, sb, n) => resampleOpen(path.slice(idx(sa), idx(sb) + 1), n);

  // width: calligraphic knots, then the logo's taper from the heaviest point.
  // Like the logo's crescents, the tail decays to ~quarter weight and lifts
  // off in a soft bullet tip rather than a hairline.
  const [sMax, wMax] = P.width.at(-1);
  const decay = (d) => wMax * Math.exp((-P.taper * d * d) / (d + 0.15));
  const capLen = (P.capK * decay(1)) / 2 / (L - sMax);
  const cap0 = 1 - capLen;
  const tailW = (d) => (d <= cap0 ? decay(d) : decay(cap0) * Math.max(0, Math.cos((Math.PI / 2) * ((d - cap0) / capLen))) ** P.capPow);
  const knotsT = [0.08, 0.18, 0.3, 0.42, 0.55, 0.68, 0.8, 0.9, cap0 - 0.02, cap0, cap0 + capLen * 0.5, cap0 + capLen * 0.8, cap0 + capLen * 0.95, 1];
  const W = pchip([...P.width, ...knotsT.map((d) => [sMax + d * (L - sMax), tailW(d)])]);
  const B = pchip(P.bias.map(([s, b]) => [Math.min(s, L), b]));

  const c = P.cuts;
  const ranges = [[0, c[0]], [c[0], c[1]], [c[1], c[2]], [c[2], c[3]], [c[3], c[4]], [c[4], L]];
  const seam = P.seam;
  const cosTaper = (x) => Math.cos((Math.PI / 2) * Math.min(1, x)) ** 0.8;

  /**
   * Stroke crescent k, slid back along the path by D staff spaces. It keeps
   * its own seams (pointed tips) but takes the stroke's width wherever it is,
   * so wherever it overlaps ink already laid it is invisible. While sliding,
   * the tail gets a temporary pointed front (the brush tip).
   */
  function strokePiece(k, D = 0, n = 260, frame = false) {
    const [a, b] = ranges[k];
    const first = k === 0;
    const last = k === ranges.length - 1;
    const A = first ? a : a - seam;
    const Bn = last ? b : b + seam;
    const front = last && D > 0 ? Math.min(seam, 2 * D) : 0;
    const width = (u) => {
      const sr = A + (Bn - A) * u; // position in the piece's own (final) frame
      let f = 1;
      if (!first && sr < a) f = Math.min(f, cosTaper((a - sr) / seam));
      if (!last && sr > b) f = Math.min(f, cosTaper((sr - b) / seam));
      if (front && sr > Bn - front) f = Math.min(f, cosTaper((sr - (Bn - front)) / front));
      return W(clamp(sr - D, 0, L)) * Math.max(0, f);
    };
    const bias = (u) => B(clamp(A + (Bn - A) * u - D, 0, L));
    const C = sub(A - D, Bn - D, n);
    if (!frame) return brushBias(C, width, bias);
    // brush-space form: centreline + half-width on each side (left = curl's inside)
    const u = (j) => j / (n - 1);
    return { C, wl: C.map((_, j) => (width(u(j)) / 2) * (1 + bias(u(j)))), wr: C.map((_, j) => (width(u(j)) / 2) * (1 - bias(u(j)))) };
  }

  // ball + neck: one filleted teardrop
  const R = P.headR;
  const neck = strokePiece(0);
  const head = closedUnion([(x, y) => Math.hypot(x, y) - R, (x, y) => sdPoly(x, y, neck)], boxOf([...neck, ...disc([0, 0], R)]), P.fillet, 0.006);

  // dots lean back toward the hollow, as if flung out of it
  const d = P.dot;
  const lean = (q) => (Math.atan2(P.hollow[1] - q[1], P.hollow[0] - q[0]) * 180) / Math.PI;
  const dHi = [d.x, -d.y];
  const dLo = [d.x, d.y];

  const at = (s) => path[idx(s)];
  return {
    head,
    strokes: [1, 2, 3, 4, 5].map((k) => strokePiece(k)),
    dotHi: dotShape(dHi, d.r, P.dotTear, lean(dHi)),
    dotLo: dotShape(dLo, d.r, P.dotTear, lean(dLo)),
    strokePiece, ranges, L, R, dHi, dLo,
    tailA: at(c[4]), tailE: at(L), tailMid: at((c[4] + L) / 2),
  };
}

// fit the rest pose into logo space: height P.Y, bbox centred on CX
const G = geometry();
const bb = boxOf([G.head, ...G.strokes, G.dotHi, G.dotLo].flat());
const K = (P.Y[1] - P.Y[0]) / (bb[3] - bb[2]);
const OFF = [CX - ((bb[0] + bb[1]) / 2) * K, (P.Y[0] + P.Y[1]) / 2 - ((bb[2] + bb[3]) / 2) * K];
const toLogo = ([x, y]) => [OFF[0] + x * K, OFF[1] + y * K];
const toLogoAll = (pts) => pts.map(toLogo);
export const STAFF = K; // one staff space in logo units

const ball = toLogo([0, 0]);
const BALL_R = G.R * K;
const HOLLOW = toLogo(P.hollow);
const tailA = toLogo(G.tailA);
const tailE = toLogo(G.tailE);
const tailLen = Math.hypot(tailE[0] - tailA[0], tailE[1] - tailA[1]);
const tDir = [(tailE[0] - tailA[0]) / tailLen, (tailE[1] - tailA[1]) / tailLen];
const tMid = toLogo(G.tailMid);
const nSign = (tMid[0] - HOLLOW[0]) * -tDir[1] + (tMid[1] - HOLLOW[1]) * tDir[0] > 0 ? 1 : -1;
const TN = [-tDir[1] * nSign, tDir[0] * nSign]; // tail normal, pointing out of the curl

// Logo order [L0, R0, L1, R1, L2, R2, L3, R3] → clef part, chosen so no two
// paths cross and nothing leaves the frame. The whole logo turns clockwise:
//  L3 (the logo's heart) is flung out of the hollow first → upper dot
//  L2, L1 turn up as a nested wheel → top, shoulder (written by the pen)
//  L0, the big outer arc, rolls in behind them → ball + neck
//  R3, R2 turn down as a nested wheel → lower down-stroke, tail
//  R1 closes into the space they leave → down-stroke (biggest → heaviest)
//  R0 condenses → lower dot
const ROLE = ["head", "dotLo", "shoulder", "descent", "top", "tail", "dotHi", "lower"];
const STROKE_K = { head: 0, top: 1, shoulder: 2, descent: 3, lower: 4, tail: 5 };
const SHAPE = {
  head: G.head,
  top: G.strokes[0],
  shoulder: G.strokes[1],
  descent: G.strokes[2],
  lower: G.strokes[3],
  tail: G.strokes[4],
  dotHi: G.dotHi,
  dotLo: G.dotLo,
};

const REST = ROLE.map((role) => {
  const outline = toLogoAll(SHAPE[role]);
  const c = role === "head" ? ball : role === "dotHi" ? toLogo(G.dHi) : role === "dotLo" ? toLogo(G.dLo) : centroid(outline);
  return { outline, origin: c, meta: { role, c, stroke: STROKE_K[role] ?? -1 } };
});

// ------------------------------------------------------------- hold motion
// One kick = anticipate (inhale) → BOOM (squash, ball punch, dots blown out,
// tail flung) → rebound (stretch past rest, dots/tail swing back) → settle.
const PIVOT = [CX, CY + 70]; // squash about a low pivot: the glyph thumps down into it

/** Hold parameters at time t (s) for a 120 bpm kick — what a runtime frame() computes. */
export function hold(t, bpm = 120) {
  const period = 60 / bpm;
  const tau = t % period; // since the kick
  const pre = period - tau; // until the next kick
  const hit = (1 - Math.exp(-tau / 0.014)) * Math.exp(-tau / 0.12) * Math.cos(2 * Math.PI * 3 * tau); // punch, rings once
  const coil = Math.exp(-pre / 0.07); // inhale just before the kick
  const pluck = (1 - Math.exp(-tau / 0.02)) * Math.exp(-tau / 0.32) * Math.cos(2 * Math.PI * 4 * tau); // the string rings longer
  const pos = Math.max(0, hit); // the punch
  const neg = Math.max(0, -hit); // the rebound lobe: softer than the hit
  return {
    sy: 1 - 0.18 * pos + 0.07 * neg + 0.03 * coil,
    tilt: 3 * pos - 1.5 * neg - 3 * coil,
    lift: 14 * pos - 5 * neg - 3 * coil,
    head: 1 + 0.2 * pos - 0.06 * coil,
    dots: 1.15 * pos - 0.4 * neg - 0.35 * coil,
    tail: pluck - 0.7 * coil,
  };
}

/**
 * Live position of a static target point (x, y): exactly what a runtime
 * point() hook does, allocation-free in spirit. Ball and dots stay round
 * under squash; the neck blends from the ball's rigid motion into the
 * stroke's squash.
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
    const w = smooth(BALL_R * 0.95, BALL_R * 1.7, Math.hypot(x - ball[0], y - ball[1]));
    const r = rigid(ball, q.head ?? 1, x, y);
    const f = A(x, y);
    return [mix(r[0], f[0], w), mix(r[1], f[1], w)];
  }
  if (role === "dotHi" || role === "dotLo") {
    const k = q.dots ?? 0;
    const up = role === "dotHi" ? -1 : 1;
    // blown out and apart on the kick; drawn in toward the curl on the inhale
    const to = A(meta.c[0] + k * 0.42 * K, meta.c[1] + up * k * 0.3 * K);
    const from = A(meta.c[0], meta.c[1]);
    const grow = 1 + 0.2 * Math.max(0, k) - 0.08 * Math.max(0, -k);
    const r = rigid(meta.c, grow, x, y);
    return [r[0] + to[0] - from[0], r[1] + to[1] - from[1]];
  }
  if (role === "tail" && q.tail) {
    // cantilever: pinned where the tail leaves the down-stroke, free at the tip
    const u = ((x - tailA[0]) * tDir[0] + (y - tailA[1]) * tDir[1]) / tailLen;
    const amp = q.tail * 0.34 * K * smooth(0.06, 1.05, u) ** 1.5;
    return A(x + TN[0] * amp, y + TN[1] * amp);
  }
  return A(x, y);
}

export function build(q = {}) {
  return REST.map((p) => ({ ...p, outline: p.outline.map(([x, y]) => holdPoint(p.meta, x, y, q)) }));
}

// ------------------------------------------------------------------ transit
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;

// The pen: within each run it moves along the path with a sine ease (slow
// press, fast middle, slow lift), from the first slid piece's start to the
// last one's end.
function penOf(role) {
  const run = PENS.find((r) => r.roles.includes(role));
  const s0 = G.ranges[STROKE_K[run.roles[0]]][0];
  const s1 = G.ranges[STROKE_K[run.roles.at(-1)]][1];
  return {
    S: (p) => s0 + (s1 - s0) * (0.5 - 0.5 * Math.cos(Math.PI * clamp((p - run.t0) / (run.t1 - run.t0)))),
    T: (s) => run.t0 + ((run.t1 - run.t0) * Math.acos(1 - 2 * clamp((s - s0) / (s1 - s0)))) / Math.PI,
  };
}

// Flight windows. The wheel arcs (top, shoulder) land when the pen reaches
// them and then slide; the others land straight in their slots, in drawing
// order, as the stroke reaches them.
const FLY = { head: [0.04, 0.32], top: [0], shoulder: [0], descent: [0.04, 0.38], lower: [0.02, 0.44], tail: [0, 0.4], dotHi: [0.02, 0.3], dotLo: [0.12, 0.48] };
const SLIDES = new Set(["top", "shoulder"]);
// pens: [t0, t1] over which the brush runs from the start of the first slid
// piece to the end of the last one in each run
const PENS = [
  { roles: ["top", "shoulder"], t0: 0.22, t1: 0.5 },
];

// ---- brush space: every in-flight crescent is rebuilt as a brush stroke ----
// A stroke = n centreline samples + half-widths each side. Its intrinsic form
// (length, turning per step, widths) interpolates between any two clockwise
// crescents through clockwise crescents only, so nothing in flight ever
// becomes a sliver, a claw or a blob. Uniform scaling is exact: length and
// widths scale, turning does not.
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
 * Blend two brush forms. `round` first evens out a's turning (same total turn)
 * so a logo crescent, whose bend is concentrated at its middle, relaxes into
 * a clean circular crescent before it takes on the target's curvature — no
 * hooks or chevrons on the way.
 */
const mixF = (a, b, t, round = 0) => ({
  Lam: mix(a.Lam, b.Lam, t),
  tau: a.tau.map((v, j) => mix(mix(v, a.tauMean ?? v, round), b.tau[j], t)),
  wl: a.wl.map((v, j) => mix(v, b.wl[j], t)),
  wr: a.wr.map((v, j) => mix(v, b.wr[j], t)),
});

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

const frameToLogo = ({ C, wl, wr }) => ({ C: C.map(toLogo), wl: wl.map((v) => v * K), wr: wr.map((v) => v * K) });
const strokeFrame = (k, D) => frameToLogo(G.strokePiece(k, D, NS, true));
const frameOutline = ({ C, wl, wr }) => {
  const f = intrinsic({ C, wl, wr });
  return outlineFrom(f, f.M, f.H);
};

/**
 * The fat lens a crescent contracts into before it rounds off into a ball or
 * dot: a short, full-weight clockwise stroke centred on `c`, heading `H`.
 */
function lens(c, r, H, len = 1.7) {
  const n = NS;
  const tau = new Array(n - 2).fill(rad(80) / (n - 2));
  const w = Array.from({ length: n }, (_, j) => r * 1.02 * Math.sin((Math.PI * j) / (n - 1)) ** 0.55);
  return { Lam: len * r, tau, wl: w, wr: w.slice(), M: c, H };
}

// ---- choreography -----------------------------------------------------------
const CACHE = new Map();
function plan(i, logo, target) {
  if (CACHE.has(i)) return CACHE.get(i);
  const role = REST[i].meta.role;
  const k = STROKE_K[role];
  let pl;
  // the logo crescent rebuilt in brush space (within a few units of the exact logo)
  pl = { role, src: intrinsic(logoFrame(logo)) };
  {
    if (k === undefined || k === 0) {
      // ball and dots: contract into a fat lens, then round off into the final shape
      const c = REST[i].meta.c;
      const r = (role === "head" ? P.headR : P.dot.r) * K;
      let H = role === "head" ? rad(P.phi + 90) : Math.atan2(HOLLOW[1] - c[1], HOLLOW[0] - c[0]) + Math.PI / 2;
      if (role !== "head") H = Math.abs(wrap(H - pl.src.H)) > Math.PI / 2 ? H + Math.PI : H;
      Object.assign(pl, { k, round: true, f0: FLY[role][0], f1: FLY[role][1], dst: lens(c, r, H, role === "head" ? 2.2 : 1.7) });
      const ln = outlineFrom(pl.dst, pl.dst.M, pl.dst.H);
      pl.endT = align(ln, resampleClosed(target, ln.length));
    } else if (SLIDES.has(role)) {
      const [a, b] = G.ranges[k];
      const pen = penOf(role);
      Object.assign(pl, { k, a, b, lam: b - a, pen, tA: pen.T(a), f0: FLY[role][0], f1: pen.T(a), dst: intrinsic(strokeFrame(k, b - a)) });
    } else {
      Object.assign(pl, { k, direct: true, f0: FLY[role][0], f1: FLY[role][1], dst: intrinsic(strokeFrame(k, 0)) });
    }
  }
  CACHE.set(i, pl);
  return pl;
}

const polar = (q) => [Math.atan2(q[1] - HOLLOW[1], q[0] - HOLLOW[0]), Math.hypot(q[0] - HOLLOW[0], q[1] - HOLLOW[1])];
const nearAngle = (a, ref) => {
  while (a - ref > Math.PI) a -= 2 * Math.PI;
  while (a - ref < -Math.PI) a += 2 * Math.PI;
  return a;
};

// Two nested wheels turn clockwise about the hollow — the left "(" pair up
// onto the top and shoulder, the right ")" pair down into the lower stroke and
// tail — so the whole logo visibly turns as one gesture. Within a wheel one
// shared turn and one shared scale keep the nest proportional (it never
// touches); the turn is timed so each arc reaches its landing angle as it
// lands, and each peels off onto its slot at the end.
const WHEELS = [
  { roles: ["top", "shoulder"], scale: [[0, 1], [0.08, 0.8]], first: 0.6 },
];
const wheelFns = new Map();
const landOf = (pl) => pl.tA ?? pl.f1;
function wheelOf(wh, get) {
  if (wheelFns.has(wh)) return wheelFns.get(wh);
  const turn = [[0, 0]];
  const scale = [...wh.scale];
  wh.roles.forEach((role, n) => {
    const pl = get(role);
    const [a0, r0] = polar(pl.src.M);
    let [a1, r1] = polar(pl.dst.M);
    while (a1 < a0) a1 += 2 * Math.PI;
    turn.push([landOf(pl), a1 - a0]);
    scale.push([landOf(pl), n === wh.roles.length - 1 ? r1 / r0 : wh.first]);
  });
  const fns = { turn: pchip(turn), scale: pchip(scale) };
  wheelFns.set(wh, fns);
  return fns;
}

// The choreography above is authored on a 0…0.52 clock; the morph spends the
// rest of the spring's travel settling, so the last piece lands at p ≈ 0.8.
const CLOCK = 0.65;
const SEEN = [];
function transit(pIn, logo, target, i) {
  const p = clamp(pIn, 0, 1) * CLOCK;
  const pl = plan(i, logo, target);
  SEEN[i] = { logo, target };


  if ((pl.direct || pl.round) && p >= pl.f1) return target;
  if (SLIDES.has(pl.role) && p >= pl.f1) {
    // on the stroke: slide along the path behind the pen
    const D = clamp(pl.b - pl.pen.S(p), 0, pl.lam);
    return D > 0 ? frameOutline(strokeFrame(pl.k, D)) : target;
  }

  if (p <= pl.f0) return logo; // not moving yet: the exact logo
  const u = clamp((p - pl.f0) / (pl.f1 - pl.f0));
  const [a0, r0] = polar(pl.src.M);
  const [a1raw, r1] = polar(pl.dst.M);

  const wheel = WHEELS.find((w) => w.roles.includes(pl.role));
  if (wheel && SEEN.filter(Boolean).length === 8) {
    const get = (role) => {
      const j = REST.findIndex((q) => q.meta.role === role);
      return plan(j, SEEN[j].logo, SEEN[j].target);
    };
    const wh = wheelOf(wheel, get);
    const land = landOf(pl);
    const psi = wh.turn(Math.min(p, land));
    const v = smooth(land - 0.15, land, p); // peel off the wheel
    const sz = wh.scale(Math.min(p, land));
    const rr = mix(r0 * sz, r1, v);
    const ang = mix(a0 + psi, nearAngle(a1raw, a0 + psi), v);
    const head = mix(pl.src.H + psi, nearAngle(pl.dst.H, pl.src.H + psi), v);
    // uniform scale: each crescent keeps the logo's exact character in flight
    // once the inner arc has peeled off, the outer one is alone and may tuck in
    // its size (not its orbit) to clear the stroke it just left behind
    let ks = sz;
    if (wheel.tuck && pl.role === wheel.roles.at(-1)) {
      const first = landOf(get(wheel.roles[0]));
      ks *= mix(1, wheel.tuck, smooth(first - 0.12, first, p) * (1 - v));
    }
    const scaled = { Lam: pl.src.Lam * ks, tau: pl.src.tau, tauMean: pl.src.tauMean, wl: pl.src.wl.map((w) => w * ks), wr: pl.src.wr.map((w) => w * ks) };
    const f = mixF(scaled, pl.dst, v, smooth(0, 0.7, clamp(p / land)));
    return outlineFrom(f, [HOLLOW[0] + rr * Math.cos(ang), HOLLOW[1] + rr * Math.sin(ang)], head);
  }

  // everything else: orbit about the hollow (shorter way), turn and reshape in brush space
  const e = easeIO(u);
  // the down-stroke's crescent reshapes early so its tall tip clears the dot's spot
  const beta = pl.round ? smooth(0.05, 0.75, u) : pl.role === "descent" ? smooth(0.22, 0.7, u) : smooth(0.1, 0.95, u);
  const a1 = nearAngle(a1raw, a0);
  let M;
  if (pl.role === "dotHi") {
    // flung out of the hollow, arcing over the down-stroke's ")" on its way
    const q = [mix(pl.src.M[0], pl.dst.M[0], 0.65), Math.min(pl.src.M[1], pl.dst.M[1]) - 1.5 * K];
    M = [(1 - e) ** 2 * pl.src.M[0] + 2 * (1 - e) * e * q[0] + e * e * pl.dst.M[0], (1 - e) ** 2 * pl.src.M[1] + 2 * (1 - e) * e * q[1] + e * e * pl.dst.M[1]];
  } else if (pl.round) {
    M = [mix(pl.src.M[0], pl.dst.M[0], e), mix(pl.src.M[1], pl.dst.M[1], e)];
  } else {
    // a spiral about the hollow; by default swing round first and close in
    // after, so pieces orbit past each other instead of cutting through
    // (the tail's and down-stroke's arcs turn and close in together)
    const ea = pl.role === "tail" || pl.role === "descent" ? e : easeOut(u);
    const er = e;
    M = [HOLLOW[0] + mix(r0, r1, er) * Math.cos(mix(a0, a1, ea)), HOLLOW[1] + mix(r0, r1, er) * Math.sin(mix(a0, a1, ea))];
  }
  const H = mix(pl.src.H, nearAngle(pl.dst.H, pl.src.H), e);
  // the outer right arc dips in size mid-swing so it clears the bottom edge
  const dip = pl.role === "tail" ? 1 - 0.35 * Math.sin(Math.PI * u) : 1;
  const src = dip === 1 ? pl.src : { ...pl.src, Lam: pl.src.Lam * dip, wl: pl.src.wl.map((w) => w * dip), wr: pl.src.wr.map((w) => w * dip) };
  let pts = outlineFrom(mixF(src, pl.dst, beta, smooth(0.15, 0.6, u)), M, H);
  if (pl.round) {
    // the lens rounds off into the ball / dot
    const b = smooth(0.7, 1, u);
    pts = pts.map((q, j) => [mix(q[0], pl.endT[j][0], b), mix(q[1], pl.endT[j][1], b)]);
  }
  return pts;
}

export const POSES = {
  rest: {},
  anticipate: { sy: 1.03, tilt: -3, lift: -3, head: 0.94, dots: -0.35, tail: -0.7 },
  kick: { sy: 0.82, tilt: 3, lift: 14, head: 1.2, dots: 1.15, tail: 1 },
  rebound: { sy: 1.03, tilt: -1.5, lift: -4, head: 0.97, dots: -0.3, tail: -0.6 },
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
