// Variant A — "808 decay": the kick in the time domain, left → right.
// Eight half-cycles of one sine, each a logo crescent laid on its side
// (pointed on the axis, swelled at the peak). The first cycle is tall and
// tight (the attack), then the pitch glides down — every half-cycle longer
// than the last — while the amplitude decays into a long sub tail.
import { CX, CY, SPATIAL, lobe, tumble } from "./lib.mjs";

export const BASE = { x0: 70, x1: 1270, g: 1.13, A0: 235, decay: 0.79, W0: 86, wDecay: 0.9, start: 1 };

export function build(o = {}) {
  const P = { ...BASE, ...o };
  const span = P.x1 - P.x0;
  const sum = Array.from({ length: 8 }, (_, i) => P.g ** i).reduce((a, b) => a + b, 0);
  const h0 = span / sum;
  // centre the wave vertically on its bounding box
  const A = Array.from({ length: 8 }, (_, i) => P.A0 * P.decay ** i);
  const ay = CY + (A[0] - A[1]) / 2 * P.start;
  const pieces = new Array(8);
  let x = P.x0;
  for (let i = 0; i < 8; i++) {
    const h = h0 * P.g ** i;
    const sign = (i % 2 ? -1 : 1) * P.start;
    pieces[SPATIAL[i]] = { outline: lobe(x, x + h, sign * A[i], P.W0 * P.wDecay ** i, ay), origin: [x + h / 2, ay], meta: { i } };
    x += h;
  }
  return pieces;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "coil", pieces: build({ x0: 250, x1: 1090, A0: 120, g: 1.05 }) },
    { label: "KICK", pieces: build({ x0: 150, x1: 1190, A0: 262, decay: 0.83, g: 1.04, W0: 96 }) },
    { label: "glide", pieces: build({ x0: 30, x1: 1310, A0: 150, decay: 0.74, g: 1.22, W0: 70 }) },
  ],
  transit: tumble({ lift: 50 }),
};
