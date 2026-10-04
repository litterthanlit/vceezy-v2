// Air push — iteration 2 (from variant C + B's compression gradient).
// Side-view woofer: magnet block + heavy "(" bowl cone, firing six wall-height
// pressure fronts squeezed at the mouth and spreading into rarefaction.
import { CX, CY, crescent, roundRect, swingTransit } from "./lib.mjs";

export const P = {
  ax: 268, // bowl apex
  bowlH: 470,
  bowlBow: 104,
  bowlW: 92,
  magW: 92,
  magH: 128,
  x0: 476, // first front apex
  gaps: [48, 56, 88, 138, 212], // compression -> rarefaction
  widths: [62, 56, 50, 43, 36, 30],
  heights: [404, 428, 450, 470, 484, 494],
  bows: [64, 68, 72, 76, 80, 84],
};

export function build({ squeeze = 1, fire = 0, cone = 0, recoil = 0 } = {}, p = P) {
  const ax = p.ax + cone * 22;
  const magnet = roundRect(ax - p.magW - 8 - recoil * 16, CY - p.magH / 2, ax - 8, CY + p.magH / 2, 26);
  const bowl = crescent(ax, p.bowlH, p.bowlBow - cone * 36, p.bowlW, { dir: -1, power: 0.5 });
  let x = p.x0 + fire * 30 + cone * 12;
  const waves = p.widths.map((w, k) => {
    if (k > 0) x += p.gaps[k - 1] * squeeze * (1 + fire * 0.14 * k);
    return crescent(x, p.heights[k], p.bows[k] + fire * 8, w * (1 - fire * 0.12), { power: 0.55 });
  });
  const o = [ax, CY];
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]; spatial: magnet, bowl, w0..w5
  return [
    { outline: bowl, origin: o }, // L0 -> bowl (stays a "(")
    { outline: waves[5], origin: o }, // R0
    { outline: magnet, origin: o }, // L1 -> magnet
    { outline: waves[4], origin: o }, // R1
    { outline: waves[0], origin: o }, // L2 (flips)
    { outline: waves[3], origin: o }, // R2
    { outline: waves[1], origin: o }, // L3 (flips)
    { outline: waves[2], origin: o }, // R3
  ];
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "anticipate", pieces: build({ squeeze: 0.45, cone: -1 }) },
    { label: "kick", pieces: build({ squeeze: 1.25, fire: 1, cone: 1 }) },
    { label: "rebound", pieces: build({ squeeze: 0.85, recoil: 1 }) },
  ],
  transit: swingTransit({ spin: [0, 0, 0, 0, 180, 0, -180, 0], lift: [0, 0, 0, 0, -70, 0, 70, 0] }),
};
