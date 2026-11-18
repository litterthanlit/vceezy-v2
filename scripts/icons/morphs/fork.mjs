import { CX, CY, arc, brush, line, logoOutlines } from "../morph-kit.mjs";

/**
 * Tuning fork: the logo's innermost pair closes into a fork, and the three
 * crescents either side stay where they are, as the rings it sends out.
 * Struck, it rings at A 440: the runtime makes the tines shiver and the
 * rings pulse outward from it.
 *
 *   L3 R3        the fork: each is one tine running down into its half of
 *                the bow and on down the stem. The two halves share the stem,
 *                so together they read as one fork.
 *   L2 … R0      the logo's crescents, exactly as the logo draws them.
 *
 * Each piece's `meta` carries its role; a tine its side, a ring its side and
 * ring number (0 = outermost).
 */
export const LOOK = {
  gap: 44, // tine centreline, either side of the logo centre
  top: CY - 160, // tine tips
  bow: CY + 40, // where the tines turn into the bow
  stem: CY + 182, // bottom of the stem
  w: 30, // stroke weight: close to the logo's inner crescents at their widest
};

function tine(side) {
  const { gap, top, bow, stem, w } = LOOK;
  const x = CX + side * gap;
  // Down the tine, round the bow to the centre, down the stem.
  const bend = arc([CX, bow], gap, side > 0 ? 0 : 180, 90, 40);
  const centre = [...line([x, top], [x, bow], 60), ...bend.slice(1), ...line([CX, bow + gap], [CX, stem], 40).slice(1)];
  // Round-ended: full weight along the body, a quick taper into each end like a brush lifting.
  const ends = 0.04;
  return brush(centre, (s) => w * Math.max(0.05, Math.sin((Math.PI / 2) * Math.min(1, Math.min(s, 1 - s) / ends)) ** 0.5));
}

export default function fork() {
  const logo = logoOutlines();
  const ring = (i) => ({ outline: logo[i], origin: [CX, CY], meta: { role: "ring", side: i % 2 ? 1 : -1, ring: i >> 1 } });
  return [
    ring(0),
    ring(1),
    ring(2),
    ring(3),
    ring(4),
    ring(5),
    { outline: tine(-1), origin: [CX, CY], meta: { role: "tine", side: -1, ...LOOK } },
    { outline: tine(1), origin: [CX, CY], meta: { role: "tine", side: 1, ...LOOK } },
  ];
}
