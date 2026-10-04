// Variant E — "Sub cycle": one huge, slow cycle of a sine spanning the whole
// width — the lowest note there is. The logo's two nests of crescents turn
// on their side: the left nest becomes the crest (four nested arches), the
// right nest the trough. Each strand of the crest hands over to a strand of
// the trough at a pinch on the axis, so the eight crescents draw one grooved
// sub wave. 808 decay: the trough is shallower and longer than the crest.
import { CX, CY, brush, swell } from "./lib.mjs";

export const BASE = { a: 285, b: 330, H1: 178, H2: 140, gap: 56, kH: 0.95, W: [50, 44, 38, 32], power: 0.6, dy: 18, skew: 0, x0: 0 };

/** Half-sine arch with its peak leaned by `skew` (−1..1) without moving the ends. */
export function arch(x0, x1, H, w, ay, power, skew = 0, steps = 180) {
  const c = Array.from({ length: steps + 1 }, (_, j) => {
    const t = j / steps;
    const tw = t + skew * 0.3 * Math.sin(Math.PI * t) / Math.PI; // monotone for |skew| <= 1
    return [x0 + (x1 - x0) * t, ay - H * Math.sin(Math.PI * tw)];
  });
  return brush(c, swell(w, 0, power));
}

export function build(o = {}) {
  const P = { ...BASE, ...o };
  const ay = CY + P.dy;
  // centre the whole wave horizontally: left end c1 - a - 1.5gap, right end c2 + b + 1.5gap
  const c1 = CX - (P.a + P.b) / 2 + P.x0;
  const c2 = c1 + P.a + P.b;
  const offs = [1.5, 0.5, -0.5, -1.5].map((k) => k * P.gap); // strand 0 = outer crest / inner trough
  const pieces = new Array(8);
  offs.forEach((off, i) => {
    const ai = P.a + off;
    pieces[i * 2] = { outline: arch(c1 - ai, c1 + ai, P.H1 + off * P.kH, P.W[i], ay, P.power, P.skew), origin: [c1, ay], meta: { strand: i } };
    const offT = offs[3 - i]; // R0 = outermost trough strand
    const bi = P.b - offT;
    const H = P.H2 - offT * P.kH * (P.H2 / P.H1);
    pieces[i * 2 + 1] = { outline: arch(c2 - bi, c2 + bi, -H, P.W[i], ay, P.power, P.skew), origin: [c2, ay], meta: { strand: i } };
  });
  return pieces;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "coil", pieces: build({ a: 220, b: 240, H1: 110, H2: 92, gap: 34 }) },
    { label: "KICK", pieces: build({ a: 255, b: 280, H1: 200, H2: 175, gap: 68, W: [56, 50, 44, 38] }) },
    { label: "glide", pieces: build({ a: 290, b: 380, H1: 140, H2: 88, gap: 50, skew: 0.8 }) },
  ],
};
