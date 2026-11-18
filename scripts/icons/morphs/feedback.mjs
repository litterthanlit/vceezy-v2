import { CX, CY, brush, swell } from "../morph-kit.mjs";

/**
 * Feedback: the eight crescents chain into one spiral, the way a signal fed
 * back into itself winds outward. Each crescent becomes one half-turn,
 * innermost first (L3, R3, L2, R2 … R0), alternating sides, and every
 * half-turn starts where the one before it ended. The pieces keep the logo's
 * brush: each is a tapered stroke, so the spiral pinches at every join like
 * the logo's own tips.
 *
 * The spiral is drawn round in its own plane and squashed sideways by TILT
 * into the logo's wide frame, so the runtime can turn it in that plane (un-
 * squash, rotate, squash) and it reads as a tilted disc spinning.
 *
 * Each piece's `meta` carries its turn (`turn`, 0 = innermost) and the look
 * numbers the runtime needs: `tilt` and the stroke weight `w`.
 */
export const LOOK = {
  tilt: 1.65, // horizontal stretch: the round spiral, widened to the logo's proportions
  r0: 24, // radius of the first half-turn
  step: 21.5, // each half-turn is this much wider than the last: the outermost reaches ~185 (the logo's ±190 band)
  w0: 12, // stroke weight of the innermost half-turn...
  w1: 34, // ...growing to this on the outermost: louder each time round
};

/** One half-turn of the spiral in the unsquashed plane: right half (side 1) or left half (side −1). */
function halfTurn(cy, r, side, steps = 140) {
  // Right halves run top → bottom, left halves bottom → top, so each picks up where the last ended.
  return Array.from({ length: steps + 1 }, (_, k) => {
    const a = side > 0 ? -Math.PI / 2 + (Math.PI * k) / steps : Math.PI / 2 + (Math.PI * k) / steps;
    return [r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

export default function feedback() {
  const { tilt, r0, step, w0, w1 } = LOOK;
  const pieces = new Array(8);
  // Turns from the inside out, as logo piece indices: L3, R3, L2, R2, L1, R1, L0, R0.
  const order = [6, 7, 4, 5, 2, 3, 0, 1];
  // Centres drift so consecutive half-turns meet: a right half ends at its bottom, the next (left) starts there.
  let cy = 0;
  const halves = order.map((logoIdx, turn) => {
    const r = r0 + step * turn;
    const side = logoIdx % 2 === 1 ? 1 : -1;
    if (turn > 0) {
      const prevR = r0 + step * (turn - 1);
      // previous half ended at cy + prevR (right half, bottom) or cy − prevR (left half, top)
      cy = side < 0 ? cy + prevR - r : cy - prevR + r;
    }
    return { logoIdx, turn, r, side, cy };
  });
  // Centre the whole spiral vertically on the logo.
  const top = Math.min(...halves.map((h) => h.cy - h.r));
  const bottom = Math.max(...halves.map((h) => h.cy + h.r));
  const shift = CY - (top + bottom) / 2;
  for (const h of halves) {
    const w = w0 + ((w1 - w0) * h.turn) / 7;
    const centre = halfTurn(h.cy + shift, h.r, h.side).map(([x, y]) => [CX + x * tilt, y]);
    pieces[h.logoIdx] = {
      outline: brush(centre, swell(w, 0, 0.55)),
      origin: [CX, CY],
      meta: { turn: h.turn, tilt, w },
    };
  }
  return pieces;
}
