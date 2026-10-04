// Shared helpers for the "Air push" bass concepts.
import { CX, CY, SPATIAL, brush, swell, arc, line, roundedPath, mirrorX, transform } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
export { CX, CY, SPATIAL, brush, swell, arc, line, roundedPath, mirrorX, transform };

export const RAD = Math.PI / 180;
export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (t) => t * t * (3 - 2 * t);
export const lerp = (a, b, t) => a + (b - a) * t;

/** Swell with pointed tips whose peak sits at s = peak (0..1). */
export const swellAt = (max, peak = 0.5, power = 0.6, min = 0) => (s) => {
  const u = s < peak ? (0.5 * s) / peak : 0.5 + (0.5 * (s - peak)) / (1 - peak);
  return min + (max - min) * Math.sin(Math.PI * clamp01(u)) ** power;
};

/**
 * A ")"-facing arc (convex toward +x when dir = 1, toward -x when dir = -1)
 * whose apex sits at (x, cy), chord height h, sagitta (bow) b.
 * Returns the centreline top -> bottom.
 */
export function bowArc(x, h, b, { cy = CY, dir = 1, steps = 160 } = {}) {
  if (b < 0.5) return line([x, cy - h / 2], [x, cy + h / 2], steps);
  const r = (h * h) / 4 / (2 * b) + b / 2;
  const half = Math.asin(Math.min(1, h / 2 / r)) / RAD;
  const c = [x - dir * r, cy];
  const mid = dir === 1 ? 0 : 180;
  return arc(c, r, mid - half * dir, mid + half * dir, steps);
}

/** Brush crescent on a bowArc. */
export const crescent = (x, h, b, w, { cy = CY, dir = 1, power = 0.6, peak = 0.5 } = {}) =>
  brush(bowArc(x, h, b, { cy, dir }), swellAt(w, peak, power));

/** Closed rounded rectangle outline (clockwise). */
export function roundRect(x0, y0, x1, y1, r) {
  const pts = [];
  const corner = (cx, cy, a0) => {
    for (let k = 0; k <= 16; k++) {
      const a = (a0 + (90 * k) / 16) * RAD;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  };
  corner(x1 - r, y0 + r, -90);
  corner(x1 - r, y1 - r, 0);
  corner(x0 + r, y1 - r, 90);
  corner(x0 + r, y0 + r, 180);
  return pts;
}

/** Closed polygon of a superellipse-ish "D" (flat back at x0, dome to x1). */
export function dome(x0, x1, h, { cy = CY, n = 2.4, steps = 160 } = {}) {
  const pts = [];
  const w = x1 - x0;
  for (let k = 0; k <= steps; k++) {
    const t = -90 + (180 * k) / steps;
    const c = Math.cos(t * RAD);
    const s = Math.sin(t * RAD);
    pts.push([x0 + w * Math.sign(c) * Math.abs(c) ** (2 / n), cy + (h / 2) * Math.sign(s) * Math.abs(s) ** (2 / n)]);
  }
  return pts; // closes along the flat back
}

export const centroid = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);

/** Rotate/shift `pts` (same length) so index k best matches ref[k]. */
function realign(ref, pts) {
  let best = Infinity;
  let bs = 0;
  const n = pts.length;
  for (let s = 0; s < n; s += 1) {
    let sum = 0;
    for (let k = 0; k < n; k += 2) {
      const p = pts[(k + s) % n];
      sum += (p[0] - ref[k][0]) ** 2 + (p[1] - ref[k][1]) ** 2;
      if (sum > best) break;
    }
    if (sum < best) {
      best = sum;
      bs = s;
    }
  }
  return pts.map((_, k) => pts[(k + bs) % n]);
}

/**
 * "Swing" transit: each crescent travels on a curved path while turning
 * `spin[i]` degrees about its own centre (180 flips a "(" into a ")"), and
 * pinches/stretches mid-flight. Point correspondence is recomputed against
 * the fully-turned logo piece so a flip never collapses through a sliver.
 */
export function swingTransit({ spin = [], lift = [], stretch = 0.25, pinch = 0.3, ease = smooth } = {}) {
  const cache = new Map();
  return (p, logoPts, targetPts, i) => {
    const c0 = centroid(logoPts);
    const c1 = centroid(targetPts);
    const th = (spin[i] || 0) * RAD;
    const key = i;
    if (!cache.has(key) || cache.get(key).src !== targetPts) {
      const L = logoPts.map(([x, y]) => [x - c0[0], y - c0[1]]);
      const Lr = L.map(([x, y]) => [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)]);
      const T = realign(Lr, targetPts.map(([x, y]) => [x - c1[0], y - c1[1]]));
      cache.set(key, { src: targetPts, L, T });
    }
    const { L, T } = cache.get(key);
    const e = ease(clamp01(p));
    const a = th * e;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // pinch mid-flight: squash thickness (local x after turning) and stretch length
    const m = Math.sin(Math.PI * e);
    const sx = 1 - pinch * m;
    const sy = 1 + stretch * m;
    const cx = lerp(c0[0], c1[0], e);
    const cy = lerp(c0[1], c1[1], e) + (lift[i] || 0) * m;
    return L.map(([x, y], k) => {
      const rx = x * ca - y * sa;
      const ry = x * sa + y * ca;
      const qx = lerp(rx, T[k][0], e) * lerp(sx, 1, e * e);
      const qy = lerp(ry, T[k][1], e) * lerp(sy, 1, e * e);
      return [cx + qx, cy + qy];
    });
  };
}

/** easeOutBack-style overshoot (k = overshoot strength). */
export const backOut = (t, k = 1.4) => 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2;

/**
 * "Push" transit v2: each crescent tumbles `spin[i]` degrees in a co-rotating
 * frame (the in-between is a lerp of two same-orientation shapes, then turned,
 * so a flip stays a clean crescent the whole way), travels with a per-piece
 * delay `delay[i]` and an overshoot on position `over[i]` (fired, then settles),
 * pinching thin mid-flight.
 */
export function pushTransit({ spin = [], lift = [], delay = [], over = [], pinch = 0.35, stretch = 0.12 } = {}) {
  const cache = new Map();
  return (p, logoPts, targetPts, i) => {
    let c = cache.get(i);
    if (!c || c.src !== targetPts) {
      const c0 = centroid(logoPts);
      const c1 = centroid(targetPts);
      const th = (spin[i] || 0) * RAD;
      const L = logoPts.map(([x, y]) => [x - c0[0], y - c0[1]]);
      // target turned back into the logo piece's frame, re-indexed against it
      const Tb = targetPts.map(([x, y]) => {
        const u = x - c1[0];
        const v = y - c1[1];
        return [u * Math.cos(-th) - v * Math.sin(-th), u * Math.sin(-th) + v * Math.cos(-th)];
      });
      c = { src: targetPts, c0, c1, th, L, T: realign(L, Tb) };
      cache.set(i, c);
    }
    const d = delay[i] || 0;
    const t = clamp01((p - d) / (1 - d));
    const e = smooth(t);
    const ep = over[i] ? backOut(t, over[i]) : e;
    const a = c.th * e;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const m = Math.sin(Math.PI * e);
    const sx = 1 - pinch * m; // thinner across the stroke mid-flight
    const sy = 1 + stretch * m;
    const cx = lerp(c.c0[0], c.c1[0], ep);
    const cy = lerp(c.c0[1], c.c1[1], e) + (lift[i] || 0) * m;
    return c.L.map(([x, y], k) => {
      const u = lerp(x, c.T[k][0], e) * sx;
      const v = lerp(y, c.T[k][1], e) * sy;
      return [cx + u * ca - v * sa, cy + u * sa + v * ca];
    });
  };
}

/**
 * "Vane" transit: like pushTransit, but pieces listed in `flip` turn over in
 * depth (a vane rotating about its vertical axis: width -> 0 -> mirrored)
 * instead of spinning in the plane, and every piece can shrink mid-flight
 * (`shrink`) so the swap reads as a quick snap, not a sweep.
 */
export function vaneTransit({ flip = [], lift = [], delay = [], over = [], shrink = [], pinch = 0.25 } = {}) {
  const cache = new Map();
  return (p, logoPts, targetPts, i) => {
    let c = cache.get(i);
    if (!c || c.src !== targetPts) {
      const c0 = centroid(logoPts);
      const c1 = centroid(targetPts);
      const L = logoPts.map(([x, y]) => [x - c0[0], y - c0[1]]);
      let Tb = targetPts.map(([x, y]) => [x - c1[0], y - c1[1]]);
      if (flip[i]) Tb = Tb.map(([x, y]) => [-x, y]).reverse(); // into the logo piece's handedness
      c = { src: targetPts, c0, c1, L, T: realign(L, Tb) };
      cache.set(i, c);
    }
    const d = delay[i] || 0;
    const t = clamp01((p - d) / (1 - d));
    const e = smooth(t);
    const ep = over[i] ? backOut(t, over[i]) : e;
    const m = Math.sin(Math.PI * e);
    const turn = flip[i] ? Math.cos(Math.PI * e) : 1; // 1 -> 0 -> -1
    const s = 1 - (shrink[i] || 0) * m;
    const sx = (flip[i] ? turn : 1 - pinch * m) * s;
    const cx = lerp(c.c0[0], c.c1[0], ep);
    const cy = lerp(c.c0[1], c.c1[1], e) + (lift[i] || 0) * m;
    return c.L.map(([x, y], k) => [cx + lerp(x, c.T[k][0], e) * sx, cy + lerp(y, c.T[k][1], e) * s]);
  };
}
