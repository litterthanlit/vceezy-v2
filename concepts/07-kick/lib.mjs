// Shared helpers for the kick-drum concepts.
export * from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
import { brush, transform, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

const rad = (d) => (d * Math.PI) / 180;

/** Points along an ellipse arc (degrees clockwise on screen, 0 = right), optional rotation. */
export const ellArc = (c, rx, ry, a0, a1, steps = 180, rot = 0) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = rad(a0 + ((a1 - a0) * i) / steps);
    const x = rx * Math.cos(a);
    const y = ry * Math.sin(a);
    const r = rad(rot);
    return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)];
  });

/** Closed ellipse outline. */
export const ellipse = (c, rx, ry, rot = 0, steps = 160) => ellArc(c, rx, ry, 0, 360, steps, rot).slice(0, -1);

/** Cubic bezier centreline. */
export const bez = (p0, p1, p2, p3, steps = 120) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
  });

/** Quadratic bezier centreline. */
export const quad = (p0, p1, p2, steps = 120) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    return [0, 1].map((k) => u * u * p0[k] + 2 * u * t * p1[k] + t * t * p2[k]);
  });

/** Width profile: flat `max` with short tapered ends (for seams that hide in overlaps). */
export const plateau = (max, tau, pow = 0.55) => (s) => max * Math.min(1, s / tau, (1 - s) / tau) ** pow;

/** Width profile peaking at `peak` (0..1) — a lopsided swell. */
export const lopsided = (max, peak = 0.5, p0 = 0.7, p1 = 0.7) => (s) =>
  s <= peak ? max * Math.sin((Math.PI / 2) * (s / peak)) ** p0 : max * Math.sin((Math.PI / 2) * ((1 - s) / (1 - peak))) ** p1;

/** Move a whole set of pieces. */
export const movePieces = (pieces, opts) => pieces.map((p) => ({ ...p, outline: transform(p.outline, opts), origin: transform([p.origin], opts)[0] }));
export const movePiece = (p, opts) => ({ ...p, outline: transform(p.outline, opts), origin: transform([p.origin], opts)[0] });

export { CX, CY, brush, transform };
