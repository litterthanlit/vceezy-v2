import { defineMorph } from "./types";

// Per-bar rhythm so the bars never move in lockstep.
const BAR_SPEED = [5.1, 6.7, 4.3, 7.9, 5.6, 4.8, 7.2, 6.1];
const BAR_PHASE = [0.0, 1.9, 3.7, 0.8, 2.6, 4.4, 1.3, 3.1];

/** Waveform: bars scale in y around their centre like a level meter. */
export const waveform = defineMorph({
  init: () => ({ sy: 1 }),
  piece(s, f) {
    const { i, t, amt } = f;
    const wave = 0.6 * Math.sin(t * BAR_SPEED[i] + BAR_PHASE[i]) + 0.4 * Math.sin(t * BAR_SPEED[i] * 1.7 + BAR_PHASE[i] * 2);
    s.sy = 1 + (0.72 + 0.28 * wave - 1) * amt;
  },
  point(s, f, x, y, _k, out) {
    out[0] = x;
    out[1] = f.piece.origin[1] + (y - f.piece.origin[1]) * s.sy;
  },
});
