// Shared helpers for the "808 sub-wave" concepts.
import { CX, CY, SPATIAL, brush, swell } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
export { CX, CY, SPATIAL, brush, swell };

export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (t) => t * t * (3 - 2 * t);
export const lerp = (a, b, t) => a + (b - a) * t;

/**
 * One half-cycle of a sine as a brush lobe: from zero crossing x0 to x1 on
 * the axis y = ay, peak height A (positive = up on screen). Pointed tips sit
 * on the axis, the weight swells to w at the peak — a logo crescent laid on
 * its side. `skew` (-1..1) leans the peak toward x0 (<0) or x1 (>0), the way
 * a decaying wave's lobes lean.
 */
export function lobe(x0, x1, A, w, ay = CY, { power = 0.6, skew = 0, steps = 160 } = {}) {
  const centre = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    // warp t so the peak moves off-centre without breaking the zero crossings
    const tw = skew === 0 ? t : t + skew * 0.22 * Math.sin(Math.PI * t) * (1 - t) * 2 * (skew > 0 ? t : 1 - t);
    return [x0 + (x1 - x0) * t, ay - A * Math.sin(Math.PI * tw)];
  });
  return brush(centre, swell(w, 0, power));
}

/** Brush along `centre` whose width is width(sGlobal) over a sub-range [sa, sb] of a longer stroke. */
export function brushRange(centre, width, sa, sb) {
  return brush(centre, (s) => width(sa + (sb - sa) * s));
}

/** Arc-length parametrised resample of an open polyline: returns { at(s) -> [x,y], len }. */
export function param(poly) {
  const cum = [0];
  for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
  const len = cum[cum.length - 1];
  const at = (s) => {
    const target = clamp01(s) * len;
    let lo = 0;
    let hi = cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid;
      else hi = mid;
    }
    const t = (target - cum[lo]) / (cum[hi] - cum[lo] || 1);
    return [poly[lo][0] + (poly[hi][0] - poly[lo][0]) * t, poly[lo][1] + (poly[hi][1] - poly[lo][1]) * t];
  };
  return { at, len };
}

/** Sub-polyline of a parametrised curve between arc fractions sa..sb. */
export const slice = (P, sa, sb, steps = 120) => Array.from({ length: steps + 1 }, (_, i) => P.at(sa + ((sb - sa) * i) / steps));

const centroid = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);

/**
 * "Tumble" transit: every crescent spins about its own centre as it flies,
 * turning on its side to become a lobe, while its path swings through an arc
 * (`lift` px at mid-flight, up for crests, down for troughs) and the stroke
 * pinches thin mid-air before swelling into place.
 */
export function tumble({ lift = 60, pinch = 0.35, spinExtra = 0 } = {}) {
  return (p, logoPts, targetPts, i) => {
    const c0 = centroid(logoPts);
    const c1 = centroid(targetPts);
    const L = logoPts.map(([x, y]) => [x - c0[0], y - c0[1]]);
    const T = targetPts.map(([x, y]) => [x - c1[0], y - c1[1]]);
    let sx = 0;
    let sd = 0;
    L.forEach((l, k) => {
      sx += l[0] * T[k][1] - l[1] * T[k][0];
      sd += l[0] * T[k][0] + l[1] * T[k][1];
    });
    const th = Math.atan2(sx, sd) + spinExtra * (i % 2 ? -1 : 1);
    const e = smooth(p);
    const a = th * e;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const [cb, sb] = [Math.cos(-th), Math.sin(-th)];
    const dir = c1[1] < CY ? -1 : 1;
    const cx = lerp(c0[0], c1[0], e);
    const cy = lerp(c0[1], c1[1], e) + dir * lift * Math.sin(Math.PI * e);
    const squeeze = 1 - pinch * Math.sin(Math.PI * e);
    return L.map((l, k) => {
      const tr = [T[k][0] * cb - T[k][1] * sb, T[k][0] * sb + T[k][1] * cb]; // target un-rotated
      const m = [lerp(l[0], tr[0], e), lerp(l[1], tr[1], e)];
      const r = [m[0] * ca - m[1] * sa, m[0] * sa + m[1] * ca];
      return [cx + r[0] * squeeze, cy + r[1] * squeeze];
    });
  };
}
