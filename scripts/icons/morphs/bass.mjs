import { CX, CY, logoOutlines } from "../morph-kit.mjs";
import { dotRow } from "./dots.mjs";

/**
 * Bass: the logo's own outer crescents frame a line of beads — ( - •••• - ).
 *
 *   L0 R0          the logo's crescents, exactly as the logo draws them: the
 *                  walls the bass pushes against.
 *   L1 R1          a dash each: the line's end caps, a dot the runtime
 *                  stretches sideways (meta `w`).
 *   L2 L3 R3 R2    sixteen round beads on the centre line, four to a piece
 *                  in one outline (see ./dots.mjs), evenly spaced.
 *
 * Beads and dashes share one radius, so the line reads as one weight. Each
 * piece's `meta` carries its role (and a wall its side); the line's pieces
 * also carry their dot centres (`dots`) and radius (`r`), a dash its reach (`w`).
 */
export default function bass() {
  const R = 13; // bead radius: weighty next to the logo's crescents, still a dotted line at rest...
  const GAP = 33; // ...and close enough that a kick's swell strings the beads together like pearls
  const BEADS = 16;
  const DASH = 349; // dash centres, either side of the logo centre: three spacings past the last bead, well clear of the walls
  const W = 16; // how far each end of a dash reaches past its dot
  const logo = logoOutlines();
  const at = (j) => Math.round((CX + (j - (BEADS - 1) / 2) * GAP) * 10) / 10;
  const beads = (from) => {
    const dots = [0, 1, 2, 3].map((j) => at(from + j));
    return { outline: dotRow(dots, R), origin: [CX, CY], meta: { role: "beads", dots, r: R } };
  };
  const dash = (side) => {
    const dots = [CX + side * DASH];
    return { outline: dotRow(dots, R), origin: [CX, CY], meta: { role: "dash", dots, r: R, w: W } };
  };
  const wall = (i, side) => ({ outline: logo[i], origin: [CX, CY], meta: { role: "wall", side } });
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]
  return [wall(0, -1), wall(1, 1), dash(-1), dash(1), beads(0), beads(12), beads(4), beads(8)];
}
