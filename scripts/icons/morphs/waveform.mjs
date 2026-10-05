import { CX, CY, SPATIAL, line, arc } from "../morph-kit.mjs";

/**
 * Waveform: thirty-two thin capsule bars (straight sides, fully round ends),
 * evenly spaced across most of the logo's width and mirrored around the
 * centre line like a voice recorder's trace. Each logo crescent becomes the
 * run of four neighbouring bars nearest it.
 *
 * The rest shape is every bar at its quietest: a round dot of the bars'
 * width. The builder resamples each outline evenly by arc length, so a
 * full-height capsule would leave its caps a point or two each; a dot gets
 * ~20 points all round. The runtime grows a bar by moving its top half
 * up and its bottom half down — the caps keep their shape, the sides become
 * straight — so dots are exact and bars stay round-ended at any height.
 *
 * One closed outline holds the four dots: it runs left → right over the tops
 * of the bars, round the last one, and back right → left under them, joined
 * by zero-width seams on CY that the way out and the way back share. Every
 * bar grows about CY, so the seams never enclose any area.
 *
 * Each piece's `meta` carries its bars' centres (`bars`, left → right), their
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
    const bars = slots.map((slot) => Math.round((CX + (slot - (BARS - 1) / 2) * GAP) * 10) / 10);
    // Angles are degrees clockwise on screen: 180 → 360 runs over the top of a dot, 0 → 180 under it.
    const seam = (a, b) => line([a, CY], [b, CY], 8);
    const outline = [...arc([bars[0], CY], R, 0, 360, 64)]; // the first dot, all the way round
    for (let j = 1; j < PER - 1; j++) outline.push(...seam(bars[j - 1] + R, bars[j] - R), ...arc([bars[j], CY], R, 180, 360, 32));
    outline.push(...seam(bars[PER - 2] + R, bars[PER - 1] - R), ...arc([bars[PER - 1], CY], R, 180, 540, 64)); // the last dot, all the way round
    for (let j = PER - 2; j > 0; j--) outline.push(...seam(bars[j + 1] - R, bars[j] + R), ...arc([bars[j], CY], R, 0, 180, 32));
    outline.push(...seam(bars[1] - R, bars[0] + R).slice(0, -1)); // home to the start, without repeating it
    pieces[logoIdx] = { outline, origin: [CX, CY], meta: { bars, slots, r: R, h: H } };
  });
  return pieces;
}
