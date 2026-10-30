import { CX, CY, N } from "../morph-kit.mjs";

/**
 * 808: the logo becomes Siri's wave in ink — filled lobes, pinched to points
 * at both ends, overlapping like panes of smoked glass.
 *
 * Every piece is a lens on one shared grid across the wave: a pointed tip at
 * each end (CX ± half on the centre line) and GRID places between them, where
 * the lens has a point on its upper edge and one on its lower edge. The
 * runtime (src/components/icons/morphs/sub808.ts) moves only those edge
 * points up and down, drawing each logo ring as one wave: its left crescent
 * becomes the lobes the wave swings up into, its right crescent the lobes it
 * swings down into, both on a thin spine that pinches to the tips. The outline
 * is laid out point by point (`sampled`): tip, upper edge left → right, tip,
 * lower edge right → left.
 *
 * The rest shape here never shows; it only lines the points up with the
 * logo's crescents: a lens, the outer rings fuller. Each piece's `meta`
 * carries the look numbers the runtime draws with.
 */
export const LOOK = {
  half: 630, // tip to tip: CX ± half, just past the logo's own ends
  A: 165, // full-scale lobe height (logo units), well inside the logo's ±190 band
  spine: 3.2, // half-thickness of the spine mid-wave; it tapers to the tips
  alpha: 0.7, // one wave's ink; where waves overlap the ink deepens
};

/** Places along each edge between the two tips. */
const GRID = (N - 2) / 2;

/** Rest stand-in for each ring, outermost first: how far its lens bulges at the middle. */
const REST = [40, 30, 20, 12];

export default function sub808() {
  const { half } = LOOK;
  const places = Array.from({ length: GRID }, (_, n) => -2 + (4 * (n + 1)) / (GRID + 1));
  return Array.from({ length: 8 }, (_, i) => {
    const bulge = (x) => 2 + REST[i >> 1] * Math.exp(-x * x);
    const upper = places.map((x) => [CX + (x * half) / 2, CY - bulge(x)]);
    const lower = places.map((x) => [CX + (x * half) / 2, CY + bulge(x)]).reverse();
    const outline = [[CX - half, CY], ...upper, [CX + half, CY], ...lower];
    return { outline, sampled: true, origin: [CX, CY], meta: { ...LOOK, grid: GRID } };
  });
}
