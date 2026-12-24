import { CX, CY, SPATIAL, curve, line, sampleEdges } from "../morph-kit.mjs";

/**
 * Scratch: a whole sound pulled out of time. A solid disc cut into eight
 * slices, each slid to where the hand was a moment before the slice above:
 * read down the page, the edge traces the gesture. In silence it is a circle.
 */
const R = 260;
const CUT = 7;
/** The hand, one slice per moment. */
const SLIDE = [-60, 70, 236, 300, 110, -190, -330, -150];

export default function scratch() {
  const pieces = [];
  const h = (2 * R) / 8;
  SLIDE.forEach((dx, n) => {
    const top = -R + n * h + (n ? CUT / 2 : 0);
    const bottom = -R + (n + 1) * h - (n < 7 ? CUT / 2 : 0);
    const side = (sign) => (y) => [CX + dx + sign * Math.sqrt(Math.max(0, R * R - y * y)), CY + y];
    const right = curve(side(1), top, bottom);
    const left = curve(side(-1), bottom, top);
    pieces[SPATIAL[n]] = {
      outline: sampleEdges([right, line(right.at(-1), left[0]), left, line(left.at(-1), right[0])]),
      origin: [CX, CY],
      sampled: true,
      meta: { n, dx },
    };
  });
  return pieces;
}
