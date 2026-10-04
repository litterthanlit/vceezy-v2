// Shared helpers for the "Driver, evolved" concept variants.
import { CX, CY, brush, swell, arc, line, roundedPath, transform } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

export { CX, CY, brush, swell, arc, line, roundedPath, transform };
export const C = [CX, CY];

/** Closed disc outline. */
export const disc = (c, r, n = 160) => arc(c, r, 0, 360 - 360 / n, n - 1);

/** Closed ellipse outline (rx, ry), rotated by rot degrees. */
export const ellipse = (c, rx, ry, rot = 0, n = 160) =>
  transform(
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI;
      return [c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)];
    }),
    { origin: c, rotate: rot }
  );

/** Moon / crescent: disc of radius r minus a disc offset by (ox, oy) of radius r2 — computed as a lens-safe closed outline. */
export function crescentMoon(c, r, r2, ox, oy, n = 200) {
  // Outer boundary: points of circle A not inside circle B; inner boundary: points of circle B inside A (reversed).
  const B = [c[0] + ox, c[1] + oy];
  const inB = (p) => Math.hypot(p[0] - B[0], p[1] - B[1]) < r2;
  const inA = (p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < r;
  // Find intersection angles numerically by walking circle A.
  const A = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI;
    A.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
  }
  // rotate so we start just after leaving B
  let start = A.findIndex((p, i) => inB(A[(i - 1 + n) % n]) && !inB(p));
  if (start < 0) return A; // no overlap
  const outer = [];
  for (let k = 0; k < n; k++) {
    const p = A[(start + k) % n];
    if (inB(p)) break;
    outer.push(p);
  }
  // inner: walk circle B backwards from end of outer to start of outer, keeping points inside A
  const e = outer[outer.length - 1];
  const s = outer[0];
  const angB = (p) => Math.atan2(p[1] - B[1], p[0] - B[0]);
  let a0 = angB(e);
  let a1 = angB(s);
  // go the way that stays inside A
  const mid = (x, y) => (x + y) / 2;
  const test = (a) => inA([B[0] + r2 * Math.cos(a), B[1] + r2 * Math.sin(a)]);
  let b1 = a1;
  while (b1 > a0) b1 -= 2 * Math.PI;
  let b2 = a1;
  while (b2 < a0) b2 += 2 * Math.PI;
  const end = test(mid(a0, b1)) ? b1 : b2;
  const inner = [];
  for (let k = 1; k < n; k++) {
    const a = a0 + ((end - a0) * k) / n;
    inner.push([B[0] + r2 * Math.cos(a), B[1] + r2 * Math.sin(a)]);
  }
  return [...outer, ...inner];
}

/** Closed rounded-rect path (centre c, half sizes hx, hy, corner r), starting at top centre, clockwise. */
export function roundedRectLoop(c, hx, hy, r) {
  const [x, y] = c;
  return roundedPath(
    [
      [x, y - hy],
      [x + hx, y - hy],
      [x + hx, y + hy],
      [x - hx, y + hy],
      [x - hx, y - hy],
      [x, y - hy],
    ],
    r
  );
}

/** Ease helpers */
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const smooth = (t) => t * t * (3 - 2 * t);

/** Lerp two aligned outlines. */
export const lerpPts = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);

/**
 * Vortex transit: straight lerp, then pulled toward the centre and swirled
 * around it mid-flight (zero at both ends, so p=0 is the exact logo and p=1
 * the exact target).
 */
export const vortex = ({ pull = 0.35, twist = 50, centre = C } = {}) => (p, a, b, i) => {
  const m = lerpPts(a, b, p);
  const env = Math.sin(Math.PI * clamp01(p));
  const ring = 3 - Math.floor(i / 2); // 3 = outermost logo pair, 0 = innermost
  return transform(m, { origin: centre, scale: 1 - pull * env, rotate: twist * env * (0.55 + 0.15 * ring) });
};

/**
 * Seamless "stressed" ring (like a high-contrast serif O): one brush stroke
 * round a full circle, thinnest at `thinAt` degrees, thickest opposite. The
 * ends overlap by `overlap` degrees at matching widths, so no seam shows.
 */
export function stressedRing(c, r, wmin, wmax, thinAt = 225, overlap = 14, steps = 260) {
  const a0 = thinAt - overlap / 2;
  const span = 360 + overlap;
  const centre = arc(c, r, a0, a0 + span, steps);
  return brush(centre, (s) => {
    const th = ((a0 + s * span - thinAt) * Math.PI) / 180;
    return wmin + ((wmax - wmin) * (1 - Math.cos(th))) / 2;
  });
}

/** Plateau width profile: flat `max` with short tapered ends (tips hidden in overlaps). */
export const plateau = (max, tau = 0.06, pow = 0.55) => (s) => max * Math.min(1, s / tau, (1 - s) / tau) ** pow;
