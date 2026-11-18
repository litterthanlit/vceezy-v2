import { CX, CY } from "../morph-kit.mjs";
import { K, dome, halfRing, stroke } from "./plane.mjs";

/**
 * Speaker: the disc's rings, but each sits a little lower than the last, so
 * the cone sinks into the page; the innermost pair is the dust cap, a dome
 * standing on the plane. Each ring is one closed ring split down the middle:
 * the left crescent its left half, the right crescent its right half.
 *
 * Rings, outermost first: [drop below centre, radius, width seen flat-on].
 * Each piece's `meta` carries its ring (0 = outermost, 3 = the cap), its drop
 * `dy`, radius `rx` and the plane's squash `k`.
 */
export const RINGS = [
  [-14, 578, 94],
  [14, 370, 66],
  [40, 200, 60],
];
export const CAP = { dy: 56, rx: 86, h: 34 };

export default function speaker() {
  const pieces = [];
  RINGS.forEach(([dy, rx, W], r) => {
    const meta = { ring: r, dy, rx, k: K };
    pieces.push(
      { outline: halfRing(dy, rx, W, false), origin: [CX, CY + dy], meta: { ...meta, side: -1 } },
      { outline: halfRing(dy, rx, W, true), origin: [CX, CY + dy], meta: { ...meta, side: 1 } },
    );
  });
  const cap = dome(CAP.dy, CAP.rx, CAP.h);
  const meta = { ring: 3, dy: CAP.dy, rx: CAP.rx, h: CAP.h, k: K };
  pieces.push(
    { outline: stroke(cap, false), origin: [CX, CY + CAP.dy], meta: { ...meta, side: -1 } },
    { outline: stroke(cap, true), origin: [CX, CY + CAP.dy], meta: { ...meta, side: 1 } },
  );
  return pieces;
}
