// Air push — iteration 3.
// Side-view woofer: magnet block + heavy "(" bowl cone, firing six wall-height
// pressure fronts. The fronts nest like the logo's crescents, with slivers of
// air that open from hairline (compression) to wide (rarefaction).
import { CX, CY, crescent, roundRect, swingTransit } from "./lib.mjs";

export const P = {
  ax: 288, // bowl apex
  bowlH: 470,
  bowlBow: 104,
  bowlW: 86,
  magW: 90,
  magH: 126,
  x0: 492, // first front apex
  widths: [64, 57, 50, 43, 36, 30],
  slivers: [10, 14, 34, 70, 124], // negative space between fronts at the apex
  heights: [410, 430, 450, 468, 484, 496],
  bows: [66, 70, 74, 78, 82, 86],
};

export function build(
  { coneDx = 0, coneBow = 0, coneH = 0, magDx = 0, frontDx = 0, overlap = 1, spread = 1, wScale = 1, hScale = 1, bowAdd = 0, fade = [] } = {},
  p = P
) {
  const ax = p.ax + coneDx;
  const magnet = roundRect(ax - p.magW - 8 + magDx, CY - p.magH / 2, ax - 8, CY + p.magH / 2, 26);
  const bowl = crescent(ax, p.bowlH + coneH, p.bowlBow + coneBow, p.bowlW, { dir: -1, power: 0.5 });
  let x = p.x0 + frontDx;
  const waves = p.widths.map((w, k) => {
    if (k > 0) x += ((p.widths[k - 1] + w) / 2) * overlap + p.slivers[k - 1] * spread;
    const ww = w * wScale * (1 - (fade[k] || 0));
    return crescent(x, p.heights[k] * hScale, p.bows[k] + bowAdd * (1 + k * 0.2), Math.max(ww, 3), { power: 0.55 });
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

export const POSES = {
  rest: {},
  // inhale: cone sucked deep, fronts dragged back and crushed together
  anticipate: { coneDx: -26, coneBow: 34, coneH: -14, magDx: -10, frontDx: -58, overlap: 0.62, spread: 0.12, wScale: 1.1, hScale: 0.94 },
  // kick: cone punches flat, fronts blasted out, the far ones thinning as they go
  kick: { coneDx: 34, coneBow: -58, coneH: 24, magDx: 14, frontDx: 44, overlap: 1, spread: 1.75, wScale: 0.9, hScale: 1.07, bowAdd: 14, fade: [0, 0, 0.05, 0.15, 0.35, 0.6] },
  // rebound: cone overshoots back, fronts settle a little tight
  rebound: { coneDx: -8, coneBow: 14, frontDx: 10, overlap: 0.92, spread: 0.8, wScale: 1.02 },
};

export default {
  pieces: () => build(),
  poses: () => Object.entries(POSES).map(([label, o]) => ({ label, pieces: build(o) })),
  transit: swingTransit({ spin: [0, 0, 0, 0, 180, 0, -180, 0], lift: [0, 0, 0, 0, -70, 0, 70, 0] }),
};
