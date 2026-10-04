// Shared geometry for the "clef of crescents" variants.
// Staff-space clef path (from the round-1 brush clef) + brush-space tools.
import { resampleClosed, align, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
export { resampleClosed, align, CX, CY };

export const rad = (d) => (d * Math.PI) / 180;
export const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t));
export const smooth = (a, b, t) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export const mix = (a, b, t) => a + (b - a) * t;
export const centroid = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const area = (pts) => Math.abs(pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) / 2);
export const boxOf = (pts) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
};
export const cumLen = (p) => {
  const c = [0];
  for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return c;
};
export function resampleOpen(poly, n) {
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

export function curvatureCurve(start, theta0, segs, step) {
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

/** Monotone cubic through knots. */
export function pchip(ks) {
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

/** Normals of an open polyline (left normal = +90deg of travel). */
export function normals(C) {
  return C.map((p, i) => {
    const a = C[Math.max(i - 1, 0)];
    const b = C[Math.min(i + 1, C.length - 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  });
}

/** Outline of a brush frame {C, wl, wr} (wl on the left normal). */
export function frameOutline({ C, wl, wr }) {
  const N = normals(C);
  const left = C.map((p, j) => [p[0] + N[j][0] * wl[j], p[1] + N[j][1] * wl[j]]);
  const right = C.map((p, j) => [p[0] - N[j][0] * wr[j], p[1] - N[j][1] * wr[j]]);
  return [...left, ...right.reverse()];
}

export const disc = (c, r, n = 180) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * 2 * Math.PI), c[1] + r * Math.sin((i / n) * 2 * Math.PI)]);

// ---- SDF + marching squares (true fillets for ball/neck) --------------------
export function sdPoly(px, py, poly) {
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
/** Union of SDF shapes, morphologically closed by r (fillets creases only). */
export function closedUnion(sdfs, box, r, h) {
  const sdf = (x, y) => Math.min(...sdfs.map((f) => f(x, y)));
  const dil = resampleClosed(outlineOf(sdf, box, h, r), 600);
  return outlineOf((x, y) => sdPoly(x, y, dil), boxOf(dil), h, -r);
}

/** Teardrop dot area-matched to a disc of radius r, soft point along `ang` (deg). stretch > 1 elongates along ang. */
export function dotShape(c, r, sharp, ang, stretch = 1) {
  const loc = Array.from({ length: 240 }, (_, i) => {
    const t = (i / 240) * 2 * Math.PI;
    return [r * Math.cos(t), r * Math.sin(t) * (sharp ? Math.abs(Math.sin(t / 2)) ** sharp : 1)];
  });
  const k = Math.sqrt((Math.PI * r * r) / area(loc));
  const cc = centroid(loc);
  const a = rad(ang);
  const sx = Math.sqrt(stretch);
  return loc.map(([u, v]) => {
    const x = (u - cc[0]) * k * sx;
    const y = ((v - cc[1]) * k) / sx;
    return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
  });
}

// ---- brush space (transit) ---------------------------------------------------
export const NS = 64;
export function resampleFrame(C, wl, wr, n = NS) {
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
/** Brush frame -> intrinsic form. keepDs: also keep (non-uniform) segment lengths as fractions `ds`. */
export function intrinsic({ C, wl, wr }, keepDs = false) {
  const n = C.length;
  const h = [];
  for (let j = 0; j < n - 1; j++) h.push(Math.atan2(C[j + 1][1] - C[j][1], C[j + 1][0] - C[j][0]));
  const tau = [];
  for (let j = 0; j < n - 2; j++) tau.push(wrap(h[j + 1] - h[j]));
  const m = (n >> 1) - 1;
  const tauMean = tau.reduce((x, y) => x + y, 0) / tau.length;
  const Lam = cumLen(C).at(-1);
  const out = { Lam, tau, tauMean, wl, wr, M: [(C[m][0] + C[m + 1][0]) / 2, (C[m][1] + C[m + 1][1]) / 2], H: h[m] };
  if (keepDs) out.ds = C.slice(1).map((q, j) => Math.hypot(q[0] - C[j][0], q[1] - C[j][1]) / Lam);
  return out;
}
export function outlineFrom(f, M, H, s = 1) {
  const n = f.wl.length;
  const m = (n >> 1) - 1;
  const seg = f.ds ? (j) => f.ds[j] * f.Lam * s : () => (f.Lam * s) / (n - 1);
  const h = new Array(n - 1);
  h[m] = H;
  for (let j = m; j < n - 2; j++) h[j + 1] = h[j] + f.tau[j];
  for (let j = m; j > 0; j--) h[j - 1] = h[j] - f.tau[j - 1];
  const C = new Array(n);
  C[m] = [M[0] - (Math.cos(h[m]) * seg(m)) / 2, M[1] - (Math.sin(h[m]) * seg(m)) / 2];
  C[m + 1] = [M[0] + (Math.cos(h[m]) * seg(m)) / 2, M[1] + (Math.sin(h[m]) * seg(m)) / 2];
  for (let j = m + 1; j < n - 1; j++) C[j + 1] = [C[j][0] + Math.cos(h[j]) * seg(j), C[j][1] + Math.sin(h[j]) * seg(j)];
  for (let j = m; j > 0; j--) C[j - 1] = [C[j][0] - Math.cos(h[j - 1]) * seg(j - 1), C[j][1] - Math.sin(h[j - 1]) * seg(j - 1)];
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
export const mixF = (a, b, t, round = 0) => {
  const out = {
    Lam: mix(a.Lam, b.Lam, t),
    tau: a.tau.map((v, j) => mix(mix(v, a.tauMean ?? v, round), b.tau[j], t)),
    wl: a.wl.map((v, j) => mix(v, b.wl[j], t)),
    wr: a.wr.map((v, j) => mix(v, b.wr[j], t)),
  };
  if (a.ds || b.ds) {
    const n = a.wl.length;
    const U = 1 / (n - 1);
    out.ds = a.wl.slice(1).map((_, j) => mix(a.ds ? a.ds[j] : U, b.ds ? b.ds[j] : U, t));
  }
  return out;
};

/** A logo crescent in brush space, turning clockwise on screen. */
export function logoFrame(outline) {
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
  const O = [-det(col(0)) / d0 / 2, -det(col(1)) / d0 / 2];
  const ang = (q) => Math.atan2(q[1] - O[1], q[0] - O[0]);
  const am = ang(centroid(outline));
  let lo = 0, hi = 0;
  for (const q of outline) {
    const d = wrap(ang(q) - am);
    lo = Math.min(lo, d);
    hi = Math.max(hi, d);
  }
  const C = [];
  const w = [];
  for (let j = 0; j < NS; j++) {
    const phi = am + mix(lo, hi, j / (NS - 1));
    const dx = Math.cos(phi);
    const dy = Math.sin(phi);
    let rmin = Infinity, rmax = -Infinity;
    for (let k = 0; k < n0; k++) {
      const [ax, ay] = outline[k];
      const [bx, by] = outline[(k + 1) % n0];
      const ex = bx - ax, ey = by - ay;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((ax - O[0]) * ey - (ay - O[1]) * ex) / den;
      const sg = ((ax - O[0]) * dy - (ay - O[1]) * dx) / den;
      if (t > 0 && sg >= 0 && sg <= 1) {
        rmin = Math.min(rmin, t);
        rmax = Math.max(rmax, t);
      }
    }
    if (!isFinite(rmin)) {
      const q = outline.reduce((a, q) => (Math.abs(wrap(ang(q) - phi)) < Math.abs(wrap(ang(a) - phi)) ? q : a));
      rmin = rmax = Math.hypot(q[0] - O[0], q[1] - O[1]);
    }
    const rc = (rmin + rmax) / 2;
    C.push([O[0] + dx * rc, O[1] + dy * rc]);
    w.push((rmax - rmin) / 2);
  }
  w[0] = 0;
  w[NS - 1] = 0;
  return resampleFrame(C, w, w, NS);
}

/** Fat lens a crescent contracts into before rounding off into a disc. */
export function lens(c, r, H, len = 1.7) {
  const n = NS;
  const tau = new Array(n - 2).fill(rad(80) / (n - 2));
  const w = Array.from({ length: n }, (_, j) => r * 1.02 * Math.sin((Math.PI * j) / (n - 1)) ** 0.55);
  return { Lam: len * r, tau, wl: w, wr: w.slice(), M: c, H };
}

export const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOut = (t) => 1 - (1 - t) ** 3;
export const nearAngle = (a, ref) => {
  while (a - ref > Math.PI) a -= 2 * Math.PI;
  while (a - ref < -Math.PI) a += 2 * Math.PI;
  return a;
};

/**
 * A teardrop as a brush frame: a round end of radius r centred at c, tapering
 * to a soft point `tip` away along `ang` (radians), bending `bend` radians
 * clockwise over its length. Interpolates cleanly with crescents in brush
 * space (it is just a stroke with a fat, round start).
 */
export function teardropFrame(c, r, ang, tip, bend = 0, n = NS, tipPow = 0.9) {
  const len = 2 * r + tip;
  const C = [];
  const w = [];
  let x = c[0] - r * Math.cos(ang);
  let y = c[1] - r * Math.sin(ang);
  let h = ang - bend * 0.5 * (r / len); // so the ball's axis passes through c roughly
  const ds = len / (n - 1);
  for (let j = 0; j < n; j++) {
    const d = j * ds;
    C.push([x, y]);
    let ww;
    if (d <= r) ww = Math.sqrt(Math.max(0, r * r - (r - d) ** 2));
    else ww = r * Math.cos((Math.PI / 2) * clamp((d - r) / (r + tip))) ** tipPow;
    w.push(ww);
    const k = d > r ? bend / (r + tip) : 0;
    h += k * ds;
    x += Math.cos(h) * ds;
    y += Math.sin(h) * ds;
  }
  w[0] = 0;
  w[n - 1] = 0;
  return resampleFrame(C, w, w.slice(), n);
}

/** Shift a point list so its bbox stays within [y0, y1] (and x within [x0, x1]). */
export function keepInside(pts, y0 = 16, y1 = 579, x0 = 10, x1 = 1331) {
  let ymin = Infinity, ymax = -Infinity, xmin = Infinity, xmax = -Infinity;
  for (const [x, y] of pts) {
    if (y < ymin) ymin = y;
    if (y > ymax) ymax = y;
    if (x < xmin) xmin = x;
    if (x > xmax) xmax = x;
  }
  const dy = ymin < y0 ? y0 - ymin : ymax > y1 ? y1 - ymax : 0;
  const dx = xmin < x0 ? x0 - xmin : xmax > x1 ? x1 - xmax : 0;
  if (!dx && !dy) return pts;
  return pts.map(([x, y]) => [x + dx, y + dy]);
}

/** The same stroke relaxed toward a clean brush crescent: even turning, logo swell widths of equal area. */
export function relaxed(f, t, pow = 0.7) {
  if (t <= 0) return f;
  const n = f.wl.length;
  const prof = Array.from({ length: n }, (_, j) => Math.sin((Math.PI * j) / (n - 1)) ** pow);
  const sumW = f.wl.reduce((a, v, j) => a + v + f.wr[j], 0);
  const sumP = prof.reduce((a, v) => a + 2 * v, 0);
  const k = sumW / sumP;
  return {
    ...f,
    tau: f.tau.map((v) => mix(v, f.tauMean ?? v, t)),
    wl: f.wl.map((v, j) => mix(v, prof[j] * k, t)),
    wr: f.wr.map((v, j) => mix(v, prof[j] * k, t)),
  };
}
