import { CX, CY, brush, mirrorX } from "../morph-kit.mjs";

/**
 * The logo's ground plane. The logo reads as rings lying on a plane tilted
 * away from the viewer: circles squashed to K of their height, strokes
 * thinning toward the near and far edges. Targets drawn on this plane look
 * built from the logo rather than placed beside it.
 *
 * Shared by the disc and speaker morphs; geometry from the tilted-plane
 * stills (prototypes/logo-iso-icons on claude/awesome-goodall-6bbhlh).
 */

/** How far the plane is tilted away: 0.3 is the logo's own proportions. */
export const K = 0.3;
export const TOP = -Math.PI / 2;

/**
 * Outline of part of a flat ring of radius rx and width W lying on the plane,
 * from angle a0 to a1: its outer and inner edges, each an ellipse squashed by
 * K, so it thins toward the near and far edges exactly as a flat ring seen at
 * this tilt does. `tip` narrows each end toward the centre line (1 = cut
 * square), like a crescent tip. Mirrored for the right-hand piece.
 */
export function ring(c, rx, W, a0, a1, tip = [1, 1], right = false, n = 160) {
  const edge = (sign) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const s = i / n;
      const a = a0 + (a1 - a0) * s;
      const t = Math.min(tip[0] + (1 - tip[0]) * Math.min(1, s / 0.16) ** 0.7, tip[1] + (1 - tip[1]) * Math.min(1, (1 - s) / 0.16) ** 0.7);
      const r = rx + (sign * W * t) / 2;
      return [c[0] + r * Math.cos(a), c[1] + r * K * Math.sin(a)];
    });
  const outline = [...edge(1), ...edge(-1).reverse()];
  return right ? mirrorX(outline, CX) : outline;
}

/** Closed outline of a straight stroke along `pts` with full width `w[i]` at each point; mirrored for the right-hand piece. */
export function stroke({ pts, w }, right) {
  const centre = right ? mirrorX(pts, CX) : pts;
  const last = centre.length - 1;
  return brush(centre, (s) => Math.max(1, w[Math.round(s * last)]));
}

/** Left (or right) half of a closed ring centred on the mirror line, `dy` below the logo centre. */
export function halfRing(dy, rx, W, right) {
  const e = 12 / rx; // past the top and bottom, so the halves overlap into one ring and hide the corners resampling rounds off
  return ring([CX, CY + dy], rx, W, TOP + e, TOP - Math.PI - e, [1, 1], right);
}

/** Left half of a solid dome of radius rx and height H sitting on the plane, `dy` below the logo centre. */
export function dome(dy, rx, H) {
  const B = rx * K;
  const n = 120;
  const pts = [];
  const w = [];
  for (let i = 0; i <= n; i++) {
    const y = -H + ((H + B) * i) / n;
    const u = Math.min(1, Math.abs(y) / (y < 0 ? H : B));
    pts.push([CX - rx * 0.15, CY + dy + y]);
    w.push(Math.max(6, 1.7 * rx * (1 - u ** 2.4) ** (1 / 2.4)));
  }
  return { pts, w };
}

/** Unsquash a point onto the flat plane (y measured from `cy`), for runtimes that turn things in the plane. */
export const flat = ([x, y], cy = CY) => [x - CX, (y - cy) / K];
