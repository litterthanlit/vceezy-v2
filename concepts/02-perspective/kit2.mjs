// Local helpers for the perspective-subwoofer concepts.
export * from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
import { brush, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

const RAD = Math.PI / 180;

/** Points on an ellipse (centre c, radii rx/ry, rotated rot°), param angle a0→a1 (deg, clockwise on screen, 0 = right). */
export const ell = (c, rx, ry, rot, a0, a1, steps = 180) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = (a0 + ((a1 - a0) * i) / steps) * RAD;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    const r = rot * RAD;
    return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)];
  });

/** Closed solid ellipse outline. */
export const disc = (c, rx, ry, rot = 0, steps = 240) => ell(c, rx, ry, rot, 0, 360, steps).slice(0, -1);

/** Swell whose peak sits at s = peak (0..1) instead of the middle. Tips pointed unless min > 0. */
export const swellAt = (max, peak = 0.5, power = 0.6, min = 0) => (s) => {
  const u = s < peak ? (0.5 * s) / peak : 0.5 + (0.5 * (s - peak)) / (1 - peak);
  return min + (max - min) * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** power;
};

/** Flat width with short tapered ends. */
export const plateau = (max, tau = 0.08, power = 0.55) => (s) => max * Math.min(1, s / tau, (1 - s) / tau) ** power;

/** Quadratic bezier polyline. */
export const quad = (a, b, c, steps = 120) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
  });

export const stroke = (pts, w) => brush(pts, w);
export const shift = (pts, dx, dy = 0) => pts.map(([x, y]) => [x + dx, y + dy]);
export const C0 = [CX, CY];
