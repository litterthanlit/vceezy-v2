// Variant B — "Radiating sub": the kick lands in the centre and the wave
// rolls out both ways, point-symmetric like the logo's (((( )))): two tall,
// tight half-cycles at the heart, then each side glides down in pitch
// (longer lobes) and decays toward the edges.
import { CX, CY, lobe, tumble } from "./lib.mjs";

export const BASE = { half: 610, g: 1.22, A0: 215, decay: 0.72, W0: 74, wDecay: 0.86 };

export function build(o = {}) {
  const P = { ...BASE, ...o };
  const sum = [0, 1, 2, 3].map((i) => P.g ** i).reduce((a, b) => a + b, 0);
  const h0 = P.half / sum;
  const pieces = new Array(8);
  let x = CX;
  for (let i = 0; i < 4; i++) {
    const h = h0 * P.g ** i;
    const A = P.A0 * P.decay ** i * (i % 2 ? 1 : -1); // right side: trough first
    const w = P.W0 * P.wDecay ** i;
    const right = lobe(x, x + h, A, w, CY);
    const left = right.map(([px, py]) => [2 * CX - px, 2 * CY - py]);
    const ring = 3 - i; // centre lobes come from the innermost logo arcs
    pieces[ring * 2] = { outline: left, origin: [2 * CX - x - h / 2, CY] };
    pieces[ring * 2 + 1] = { outline: right, origin: [x + h / 2, CY] };
    x += h;
  }
  return pieces;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "coil", pieces: build({ half: 430, A0: 120, g: 1.1 }) },
    { label: "KICK", pieces: build({ half: 520, A0: 258, decay: 0.8, g: 1.12, W0: 86 }) },
    { label: "glide", pieces: build({ half: 640, A0: 150, decay: 0.66, g: 1.4, W0: 62 }) },
  ],
  transit: tumble({ lift: 40, pinch: 0.15 }),
};
