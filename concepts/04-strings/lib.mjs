// Shared helpers for the strings concepts.
export * from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
import { brush, line, arc, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

/** Flat-ish profile with tapered ends (taper length tau of the run, curvature pw). */
export const plateau = (max, tau = 0.08, pw = 0.55) => (s) => max * Math.min(1, s / tau, (1 - s) / tau) ** pw;

/** Width profile: pointed tips, swelling to `max` in the middle with power `pw`, never below `core` except at the tips. */
export const lensW = (max, core = 0, pw = 0.7, tipTau = 0.04) => (s) => {
  const env = Math.sin(Math.PI * s) ** pw;
  const tip = Math.min(1, s / tipTau, (1 - s) / tipTau) ** 0.6;
  return Math.max(core * tip, max * env);
};

/** Centreline of a string from a to b displaced perpendicular (in y) by fn(s). */
export const bent = (a, b, fn, steps = 160) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const s = i / steps;
    return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s + fn(s)];
  });

/** Closed disc outline. */
export const disc = (c, r, steps = 96) => arc(c, r, 0, 360 - 360 / steps, steps - 1);

/** Ellipse outline. */
export const ellipse = (c, rx, ry, steps = 96) =>
  Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)];
  });

/** Stadium / pill from a to b with radius r (solid). */
export function pill(a, b, r, steps = 48) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = ang + Math.PI / 2 + (Math.PI * i) / steps;
    out.push([a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)]);
  }
  for (let i = 0; i <= steps; i++) {
    const t = ang - Math.PI / 2 + (Math.PI * i) / steps;
    out.push([b[0] + r * Math.cos(t), b[1] + r * Math.sin(t)]);
  }
  return out;
}

/**
 * A string that ends in a round post: disc of radius R at `post`, stroke of
 * width profile `w` (s=0 at post, s=1 at far end) along centreline `centre`
 * (which starts at the post centre). Single closed outline.
 */
export function pinString(centre, R, w) {
  const stroke = brush(centre, w); // left side then right side reversed
  const n = centre.length;
  const left = stroke.slice(0, n);
  const right = stroke.slice(n).reverse();
  // drop points inside the disc
  const c = centre[0];
  const outside = (p) => Math.hypot(p[0] - c[0], p[1] - c[1]) > R;
  const L = left.filter(outside);
  const Rt = right.filter(outside);
  const angOf = (p) => Math.atan2(p[1] - c[1], p[0] - c[0]);
  const aL = angOf(L[0]);
  const aR = angOf(Rt[0]);
  // arc from right attach, the long way round, to left attach
  let a0 = aR;
  let a1 = aL;
  // choose direction going away from the stroke
  const dir = angOf(centre[Math.min(8, n - 1)]);
  let span = a1 - a0;
  while (span <= 0) span += Math.PI * 2;
  // if the short way passes over the stroke direction, go the long way
  const mid = a0 + span / 2;
  const diff = Math.abs(Math.atan2(Math.sin(mid - dir), Math.cos(mid - dir)));
  if (diff < Math.PI / 2) span -= Math.PI * 2;
  const ring = Array.from({ length: 73 }, (_, i) => {
    const a = a0 + (span * i) / 72;
    return [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)];
  });
  return [...ring, ...L, ...Rt.reverse()];
}

export { brush, line, arc, CX, CY };
