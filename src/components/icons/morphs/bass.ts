import { defineMorph } from "./types";

const BEAT_S = 0.5; // 120 bpm
const rank = (i: number) => 3 - Math.floor(i / 2);

/** Bass: the rings kick outward on the beat, innermost first. */
export const bass = defineMorph({
  init: () => ({ scale: 1 }),
  piece(s, f) {
    const beat = (((f.t - rank(f.i) * 0.03) % BEAT_S) + BEAT_S) % BEAT_S;
    s.scale = 1 + 0.085 * Math.exp(-beat / 0.08) * f.amt;
  },
  point(s, f, x, y, _k, out) {
    const [ox, oy] = f.piece.origin;
    out[0] = ox + (x - ox) * s.scale;
    out[1] = oy + (y - oy) * s.scale;
  },
});
