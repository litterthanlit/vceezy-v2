import { CX, CY, SPATIAL, brush, swell, line } from "../morph-kit.mjs";

/**
 * Waveform: sixteen thin upright brush bars (lens-tapered like the logo's
 * crescents), mirrored around the centre line like an oscilloscope trace, in
 * a centred cluster a little narrower than the logo. Each logo crescent
 * becomes the PAIR of neighbouring bars nearest it: one closed outline traces
 * bar A, runs along the centre line to bar B, traces it and runs back along
 * the same seam. The seam lies on CY with zero width (it lines up with the
 * crescent's tips), and the runtime scales every bar about its own point on
 * CY, so the seam never encloses any area and stays invisible.
 *
 * Bars are drawn at full scale, the meter's soft-capped ceiling (H fits the
 * viewBox with a little air); the runtime behaviour scales each one like a
 * level meter, down to a flat dash in silence. Each piece's `meta` carries
 * its bars' centres (`bars`, left → right), their places in the cluster
 * (`slots`, 0 … 15 left → right) and their width (`w`), so the runtime knows
 * which bar a point belongs to, which points are seam, and what each bar plays.
 */
export default function waveform() {
  const H = 540; // full scale: CY ± 270 leaves ~12 units of air at the top of the viewBox
  const GAP = 58; // bar spacing: 16 bars span ~870 of the logo's ~1250
  const W = 24; // bar width at its widest
  const pieces = new Array(8);
  SPATIAL.forEach((logoIdx, i) => {
    const slots = [2 * i, 2 * i + 1];
    const [a, b] = slots.map((slot) => CX + (slot - 7.5) * GAP);
    pieces[logoIdx] = {
      // A from its right edge on CY, seam to B's left edge, B, seam back.
      outline: [...bar(a, "right"), ...line([a + W / 2, CY], [b - W / 2, CY], 8), ...bar(b, "left"), ...line([b - W / 2, CY], [a + W / 2, CY], 8)],
      origin: [(a + b) / 2, CY],
      meta: { bars: [a, b], slots, w: W },
    };
  });
  return pieces;

  /** One lens bar at x, traced once round, starting and ending at its widest point on `side`. */
  function bar(x, side) {
    const steps = 120; // even, so the outline has a vertex exactly on CY on each side
    const pts = brush(line([x, CY - H / 2], [x, CY + H / 2], steps), swell(W, 0, 0.4));
    // brush() runs down the left edge (0 … steps), then up the right
    const start = side === "left" ? steps / 2 : steps + 1 + steps / 2;
    return [...pts.slice(start), ...pts.slice(0, start + 1)];
  }
}
