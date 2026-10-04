// Variant C — "Bowl woofer": the woofer in cross-section is itself a logo
// crescent — a heavy "(" bowl with a solid dust cap and magnet behind —
// firing five fronts that are squeezed at the mouth and spread out.
import { CX, CY, crescent, dome, roundRect, swingTransit } from "./lib.mjs";

function build({ squeeze = 1, fire = 0, cone = 0, recoil = 0 } = {}) {
  const ax = 300 + cone * 18; // cone apex (back of the bowl)
  const magnet = roundRect(ax - 100 - recoil * 14, CY - 64, ax - 8, CY + 64, 24);
  const bowl = crescent(ax, 476, 150 - cone * 30, 74, { dir: -1, power: 0.5 });
  const cap = dome(ax + 10, ax + 70 + cone * 22, 124);
  const xs = [482, 542, 620, 724, 862];
  const widths = [60, 54, 47, 40, 32];
  const heights = [400, 428, 452, 472, 488];
  const bows = [64, 68, 72, 76, 80];
  const waves = xs.map((x0, k) => {
    const x = 482 + (x0 - 482) * squeeze * (1 + fire * 0.1 * k) + fire * 24 + cone * 10;
    return crescent(x, heights[k], bows[k] + fire * 8, widths[k] * (1 - fire * 0.1), { power: 0.55 });
  });
  const o = [ax, CY];
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]; spatial: magnet, bowl, cap, w0..w4
  return [
    { outline: bowl, origin: o }, // L0 -> bowl (stays a "(")
    { outline: waves[4], origin: o }, // R0
    { outline: magnet, origin: o }, // L1 -> magnet
    { outline: waves[3], origin: o }, // R1
    { outline: cap, origin: o }, // L2 -> cap
    { outline: waves[2], origin: o }, // R2
    { outline: waves[0], origin: o }, // L3 (flips)
    { outline: waves[1], origin: o }, // R3
  ];
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "anticipate", pieces: build({ squeeze: 0.5, cone: -1 }) },
    { label: "kick", pieces: build({ squeeze: 1.2, fire: 1, cone: 1 }) },
    { label: "rebound", pieces: build({ squeeze: 0.85, recoil: 1 }) },
  ],
  transit: swingTransit({ spin: [0, 0, 0, 0, 0, 0, 180, 0], lift: [0, 0, 0, 0, 0, 0, -60, 0] }),
};
