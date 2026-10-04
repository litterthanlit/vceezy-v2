// Helpers for the "Brush bass clef" concept variants.
import { CX, CY, brush, swell, arc, line, transform, mirrorX } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

export { CX, CY, brush, swell, arc, line, transform, mirrorX };

/** Centripetal Catmull-Rom spline through points → dense open polyline. */
export function spline(pts, steps = 40) {
  const P = [pts[0], ...pts, pts[pts.length - 1]];
  const out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const d = (a, b) => Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5, 1e-4);
    const t0 = 0;
    const t1 = t0 + d(p0, p1);
    const t2 = t1 + d(p1, p2);
    const t3 = t2 + d(p2, p3);
    for (let k = i === 1 ? 0 : 1; k <= steps; k++) {
      const t = t1 + ((t2 - t1) * k) / steps;
      const L = (a, b, ta, tb) => [((tb - t) * a[0] + (t - ta) * b[0]) / (tb - ta), ((tb - t) * a[1] + (t - ta) * b[1]) / (tb - ta)];
      const A1 = L(p0, p1, t0, t1);
      const A2 = L(p1, p2, t1, t2);
      const A3 = L(p2, p3, t2, t3);
      const B1 = L(A1, A2, t0, t2);
      const B2 = L(A2, A3, t1, t3);
      out.push(L(B1, B2, t1, t2));
    }
  }
  return out;
}

/** Resample an open polyline to n points by arc length. Returns {pts, s} with s in [0,1]. */
export function resampleOpen(poly, n = 400) {
  const cum = [0];
  for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
  const total = cum[cum.length - 1];
  const pts = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const target = (k / (n - 1)) * total;
    while (j < cum.length - 1 && cum[j] < target) j++;
    const seg = cum[j] - cum[j - 1] || 1;
    const t = Math.min(1, Math.max(0, (target - cum[j - 1]) / seg));
    pts.push([poly[j - 1][0] + (poly[j][0] - poly[j - 1][0]) * t, poly[j - 1][1] + (poly[j][1] - poly[j - 1][1]) * t]);
  }
  return { pts, total };
}

/** Smooth width profile through knots [[s, w], ...] (cosine-eased between knots). */
export const knots = (ks) => (s) => {
  if (s <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (s <= ks[i][0]) {
      const [s0, w0] = ks[i - 1];
      const [s1, w1] = ks[i];
      const t = (s - s0) / (s1 - s0);
      const e = (1 - Math.cos(Math.PI * t)) / 2;
      return w0 + (w1 - w0) * e;
    }
  }
  return ks[ks.length - 1][1];
};

/** Sub-range [a, b] of an open polyline (by arc-length fraction). */
export function subPath(centre, a, b, n = 220) {
  const { pts } = resampleOpen(centre, 2000);
  const i0 = Math.round(a * 1999);
  const i1 = Math.round(b * 1999);
  return resampleOpen(pts.slice(i0, i1 + 1), n).pts;
}

/**
 * Cut one global brush stroke into overlapping segments that union back into
 * the exact stroke. Each cut [a, b] is drawn at the global width, tapering to
 * a point only inside its neighbour's full-width zone (`tip` = taper length as
 * a fraction of the whole stroke), so seams are invisible at rest but every
 * segment is a pointed crescent on its own.
 */
export function segments(centre, W, cuts, tip = 0.05) {
  return cuts.map(([a, b], k) => {
    const first = k === 0;
    const last = k === cuts.length - 1;
    const a2 = first ? a : a - tip;
    const b2 = last ? b : b + tip;
    const path = subPath(centre, Math.max(0, a2), Math.min(1, b2));
    return brush(path, (u) => {
      const s = a2 + (b2 - a2) * u;
      let f = 1;
      if (!first && s < a) f = Math.min(f, ((s - a2) / tip) ** 0.6);
      if (!last && s > b) f = Math.min(f, ((b2 - s) / tip) ** 0.6);
      return W(Math.min(1, Math.max(0, s))) * Math.max(0, f);
    });
  });
}

/** Closed disc outline. */
export const disc = (c, r, n = 160) => arc(c, r, 0, 360 - 360 / n, n - 1);

/**
 * Brush dot: a pressed brush touch — round at the heel, drawn out to a soft
 * point. `len` is the full length along `angle` (deg, screen clockwise),
 * `w` the max width. tail = fraction of len given to the pointed end.
 */
export function brushDot(c, w, len, angle = 0, tail = 0.45) {
  const a = (angle * Math.PI) / 180;
  const dir = [Math.cos(a), Math.sin(a)];
  const p0 = [c[0] - (dir[0] * len) / 2, c[1] - (dir[1] * len) / 2];
  const p1 = [c[0] + (dir[0] * len) / 2, c[1] + (dir[1] * len) / 2];
  const head = 1 - tail;
  return brush(line(p0, p1, 160), (s) => {
    if (s < head) {
      const t = s / head; // circular heel
      return w * Math.sqrt(Math.max(0, 1 - (1 - t) ** 2));
    }
    const t = (s - head) / tail;
    return w * Math.cos((Math.PI / 2) * t) ** 0.9;
  });
}

/** Displace an open polyline along its normals by d(s). */
export function displace(centre, d) {
  const n = centre.length;
  return centre.map((p, i) => {
    const a = centre[Math.max(i - 1, 0)];
    const b = centre[Math.min(i + 1, n - 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const k = d(i / (n - 1));
    return [p[0] + nx * k, p[1] + ny * k];
  });
}

export const T = transform;
export const lerpPts = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
export const bbox = (pieces) => {
  const all = pieces.flatMap((p) => p.outline);
  const xs = all.map((q) => q[0]);
  const ys = all.map((q) => q[1]);
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
};

/**
 * Smooth (G2) curve from a curvature profile. Starts at `start` heading
 * `theta0` (deg, screen-clockwise, 0 = right). `segs` = [[len, k0, k1], ...]
 * where curvature (deg per unit length, + = clockwise on screen) eases from
 * k0 to k1 over each segment's length. Returns a dense open polyline.
 */
export function curvatureCurve(start, theta0, segs, step = 1) {
  const out = [start];
  let [x, y] = start;
  let th = (theta0 * Math.PI) / 180;
  for (const [len, k0, k1] of segs) {
    const n = Math.max(2, Math.ceil(len / step));
    const ds = len / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const k = k0 + (k1 - k0) * (1 - Math.cos(Math.PI * t)) / 2;
      th += ((k * Math.PI) / 180) * ds;
      x += Math.cos(th) * ds;
      y += Math.sin(th) * ds;
      out.push([x, y]);
    }
  }
  return out;
}

export const polyLength = (p) => p.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);

/**
 * brush() with a bias: bias(s) in [-1, 1] shifts the width toward one side
 * (+ = toward the normal (-dy, dx), which is the INSIDE of a clockwise curve
 * on screen). Lets a swell grow on the outside of a curve so the inner edge
 * stays round.
 */
export function brushBias(centre, width, bias = () => 0) {
  const cum = [0];
  for (let i = 1; i < centre.length; i++) cum.push(cum[i - 1] + Math.hypot(centre[i][0] - centre[i - 1][0], centre[i][1] - centre[i - 1][1]));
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

/** segments() using brushBias with a global bias(s). */
export function segmentsBias(centre, W, B, cuts, tip = 0.05) {
  return cuts.map(([a, b], k) => {
    const first = k === 0;
    const last = k === cuts.length - 1;
    const a2 = first ? a : a - tip;
    const b2 = last ? b : b + tip;
    const path = subPath(centre, Math.max(0, a2), Math.min(1, b2));
    const g = (u) => a2 + (b2 - a2) * u;
    return brushBias(
      path,
      (u) => {
        const s = g(u);
        let f = 1;
        // cosine taper: zero slope at the joint (no corner for resampling to
        // chop), pointed at the tip
        if (!first && s < a) f = Math.min(f, Math.cos((Math.PI / 2) * Math.min(1, (a - s) / tip)) ** 0.8);
        if (!last && s > b) f = Math.min(f, Math.cos((Math.PI / 2) * Math.min(1, (s - b) / tip)) ** 0.8);
        return W(Math.min(1, Math.max(0, s))) * Math.max(0, f);
      },
      (u) => B(Math.min(1, Math.max(0, g(u))))
    );
  });
}
