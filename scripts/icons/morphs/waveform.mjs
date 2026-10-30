import { CX, CY, SPATIAL } from "../morph-kit.mjs";
import { dotRow } from "./dots.mjs";

/**
 * Waveform: thirty-two thin capsule bars (straight sides, fully round ends),
 * evenly spaced across most of the logo's width and mirrored around the
 * centre line like a voice recorder's trace. Each logo crescent becomes the
 * run of four neighbouring bars nearest it.
 *
 * The rest shape is every bar at its quietest: a round dot of the bars'
 * width, four to a piece in one outline (see ./dots.mjs). The runtime grows a
 * bar by moving its top half up and its bottom half down — the caps keep
 * their shape, the sides become straight — so dots are exact and bars stay
 * round-ended at any height.
 *
 * Each piece's `meta` carries its bars' centres (`dots`, left → right), their
 * places in the cluster (`slots`, 0 … 31 left → right), the bar radius (`r`)
 * and the full-scale bar height (`h`), which the runtime meters against.
 */
export default function waveform() {
  const H = 540; // full scale: CY ± 270 leaves ~12 units of air at the top of the viewBox
  const R = 8; // bar radius: 16 wide — thin, yet still ~1px in the 90px navbar
  const SPAN = 1094; // first to last bar centre: most of the logo's ~1250
  const PER = 4; // bars per piece
  const BARS = 8 * PER;
  const GAP = SPAN / (BARS - 1);
  const pieces = new Array(8);
  SPATIAL.forEach((logoIdx, i) => {
    const slots = Array.from({ length: PER }, (_, j) => PER * i + j);
    const dots = slots.map((slot) => Math.round((CX + (slot - (BARS - 1) / 2) * GAP) * 10) / 10);
    pieces[logoIdx] = { outline: dotRow(dots, R), origin: [CX, CY], meta: { dots, slots, r: R, h: H } };
  });
  return pieces;
}
