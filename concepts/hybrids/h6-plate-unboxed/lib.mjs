// Shared geometry for "Front plate, unboxed" variants. Logo space, angles in
// degrees screen-clockwise (0 = right, 90 = down, 180 = left, 270 = up).
import { CX, CY, brush, resampleClosed, align, flattenPath, logoPaths, signedArea } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

export { CX, CY };
export const C = [CX, CY];
export const D = Math.PI / 180;
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const smooth = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const polar = (r, deg, c = C) => [c[0] + r * Math.cos(deg * D), c[1] + r * Math.sin(deg * D)];
export const arcPts = (r, a0, a1, n = 200, c = C) => Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + ((a1 - a0) * i) / n, c));
export const disc = (c, r, n = 160, a0 = 0) => Array.from({ length: n }, (_, i) => polar(r, a0 + (360 * i) / n, c));

/** Swell with pointed tips (power < 1 = fuller belly), peak at s = peak. */
export const swellAt = (max, peak = 0.5, power = 0.6, min = 0) => (s) => {
  const u = s < peak ? (0.5 * s) / peak : 0.5 + (0.5 * (s - peak)) / (1 - peak);
  return min + (max - min) * Math.sin(Math.PI * clamp01(u)) ** power;
};

/** Ring weight at angle `deg`: w0 facing `light`, w1 opposite (cosine blend). */
export const ringW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;

/**
 * Brush stroke along a circle of radius R from a0 to a1 (degrees), with an
 * outer edge pinned to the circle (the stroke grows inward), width w(s).
 */
export function arcStroke(R, a0, a1, w, { n = 240, align = "centre", c = C } = {}) {
  const out = [];
  const inn = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const a = a0 + (a1 - a0) * s;
    const ww = w(s, a);
    const ro = align === "outer" ? R : align === "inner" ? R + ww : R + ww / 2;
    const ri = ro - ww;
    out.push(polar(ro, a, c));
    inn.push(polar(ri, a, c));
  }
  return [...out, ...inn.reverse()];
}

// ---- engine-like helpers ---------------------------------------------------
export const LOGO = logoPaths().map((d) => resampleClosed(flattenPath(d)));
export const engine = (pieces) => pieces.map((p, i) => align(LOGO[i], resampleClosed(p.outline)));
export const area = (pts) => Math.abs(signedArea(pts));
export const bbox = (pts) => {
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
export const centroid = (pts) => pts.reduce((s, q) => [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length], [0, 0]);
export const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
