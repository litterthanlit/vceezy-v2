import { need } from "./dots";
import { defineSound, mix } from "./sound";

/**
 * Scratch: a hand on the record. Every slice of the disc is where the hand was
 * a moment before the slice above it, so each push runs down the page as a
 * wave and the outline spells the gesture. When the hand stops, the slices
 * catch up one by one and the disc is whole: that is the silence.
 */
const PHRASE = 3.4;
/** [time, hand]: a push and chirps, a rest, then one slow drag let go. */
const HAND = [
  [0, 0],
  [0.16, 300],
  [0.36, -240],
  [0.5, 190],
  [0.62, -90],
  [0.78, 0],
  [1.6, 0],
  [2.3, -320],
  [2.48, 280],
  [2.68, 0],
  [PHRASE, 0],
] as const;
/** Each slice trails the one above by this much (s). */
const LAG = 0.034;

function hand(c: number) {
  const t = (c + PHRASE) % PHRASE;
  let i = 1;
  while (i < HAND.length - 1 && HAND[i][0] < t) i++;
  const [t0, x0] = HAND[i - 1];
  const [t1, x1] = HAND[i];
  const u = (t - t0) / (t1 - t0);
  return x0 + (x1 - x0) * u * u * (3 - 2 * u);
}

export const scratch = defineSound({
  phrase: PHRASE,
  start: 2.95,
  quiet: [1.1, 1.55],
  read: ({ meta }) => ({ n: need(meta, "n", "scratch"), dx: need(meta, "dx", "scratch") }),
  init: () => ({ dx: 0 }),
  piece(v, d, c, m) {
    v.dx = mix(d.dx, hand(c - d.n * LAG), m) - d.dx;
  },
  point(v, _d, x, y, _k, out) {
    out[0] = x + v.dx;
    out[1] = y;
  },
});
