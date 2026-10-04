// Variant B — "Pressure stack": an abstract heavy piston (a fat crescent) and
// seven plane-ish pressure fronts with an exponential spacing gradient:
// squeezed almost solid against the piston, opening into rarefaction.
import { CX, CY, crescent, swingTransit } from "./lib.mjs";

function build({ squeeze = 1, fire = 0, pistonDx = 0, grow = 0 } = {}) {
  const px = 262 + pistonDx;
  const piston = crescent(px, 470 + grow * 30, 92, 132, { power: 0.5 });
  const gaps = [66, 50, 58, 72, 92, 120, 156];
  const widths = [58, 52, 46, 41, 36, 31, 27];
  const heights = [420, 428, 438, 450, 462, 474, 484];
  let x = px;
  const waves = gaps.map((g, k) => {
    x += g * (k === 0 ? 1 : squeeze) * (1 + fire * 0.12 * k);
    return crescent(x, heights[k] * (1 + fire * 0.03 * k), 84 + fire * 10 * (k / 6), widths[k] * (1 - fire * 0.12), { power: 0.55 });
  });
  const o = [px, CY];
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]; spatial: piston, w0..w6
  return [
    { outline: piston, origin: o }, // L0 -> piston
    { outline: waves[6], origin: o }, // R0
    { outline: waves[0], origin: o }, // L1 (flips)
    { outline: waves[5], origin: o }, // R1
    { outline: waves[1], origin: o }, // L2 (flips)
    { outline: waves[4], origin: o }, // R2
    { outline: waves[2], origin: o }, // L3 (flips)
    { outline: waves[3], origin: o }, // R3
  ];
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "anticipate", pieces: build({ squeeze: 0.45, pistonDx: -40, grow: -0.5 }) },
    { label: "kick", pieces: build({ squeeze: 1.2, fire: 1, pistonDx: 40, grow: 1 }) },
    { label: "rebound", pieces: build({ squeeze: 0.85, pistonDx: -10 }) },
  ],
  transit: swingTransit({ spin: [180, 0, 180, 0, 180, 0, 180, 0], lift: [0, 0, -50, 0, 50, 0, -40, 0] }),
};
