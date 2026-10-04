/**
 * BASS — "Air push".
 *
 * A woofer in side view — a big magnet fused to a heavy "(" bowl cone (the
 * bowl IS a logo crescent, swollen) — shoving six wall-height pressure fronts
 * to the right. The fronts nest like the logo's crescents, but the slivers of
 * air between them open from hairline (compressed against the cone) to wide
 * (rarefaction), and the strokes thin as the energy spreads.
 *
 * Hold motion (POSES, all one parametric model so the runtime can drive it
 * continuously): inhale (cone sucked deep, magnet recoils, fronts crushed
 * into the mouth) -> KICK (cone punches out flat past the magnet, fronts
 * blasted apart, far fronts thinning to hairlines) -> rebound.
 *
 * Transit: the left half of the logo is swallowed by the driver (L0 collapses
 * into the magnet, L1 swells into the bowl); L2/L3 turn over in depth like
 * vanes and land as the first fronts; the right waves are dragged in toward
 * the cone, overshoot, and spring back out — the logo inhales, then fires.
 */
import { CX, CY, crescent, roundRect, pushTransit, vaneTransit } from "./lib.mjs";

export const P = {
  ax: 330, // bowl apex
  bowlH: 470,
  bowlBow: 104,
  bowlW: 86,
  magW: 108,
  magH: 176,
  magGap: -36, // space between magnet and the bowl's back at the apex (< 0 = fused)
  x0: 534, // first front apex
  widths: [66, 58, 51, 44, 37, 30],
  slivers: [8, 12, 40, 94, 170], // negative space between fronts at the apex
  heights: [444, 454, 463, 472, 480, 486],
  bows: [60, 64, 70, 76, 82, 88],
};

export function build(
  { coneDx = 0, coneBow = 0, coneH = 0, magDx = 0, frontDx = 0, overlap = 1, spread = 1, wScale = 1, hScale = 1, bowAdd = 0, fade = [] } = {},
  p = P
) {
  const ax = p.ax + coneDx;
  const mr = p.ax - p.bowlW / 2 - p.magGap; // the magnet is anchored; only the cone moves
  const magnet = roundRect(mr - p.magW + magDx, CY - p.magH / 2, mr, CY + p.magH / 2, 34);
  const bb = p.bowlBow + coneBow; // < 0: the cone has popped past flat, bulging forward
  const bowl = crescent(ax + (bb < 0 ? bb : 0), p.bowlH + coneH, Math.abs(bb), p.bowlW, { dir: bb < 0 ? 1 : -1, power: 0.5 });
  let x = p.x0 + frontDx;
  const waves = p.widths.map((w, k) => {
    if (k > 0) x += ((p.widths[k - 1] + w) / 2) * overlap + p.slivers[k - 1] * spread;
    const ww = w * wScale * (1 - (fade[k] || 0));
    return crescent(x, p.heights[k] * hScale, p.bows[k] + bowAdd * (1 + k * 0.2), Math.max(ww, 3), { power: 0.55 });
  });
  const o = [ax, CY];
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]; spatial: magnet, bowl, w0..w5
  return [
    { outline: magnet, origin: o }, // L0 -> magnet (outer wave swallowed into the driver)
    { outline: waves[5], origin: o }, // R0
    { outline: bowl, origin: o }, // L1 -> bowl (stays a "(")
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
  anticipate: { coneDx: -22, coneBow: 34, coneH: -16, magDx: -14, frontDx: -50, overlap: 0.7, spread: 0.1, wScale: 1.08, hScale: 0.95 },
  // kick: cone punches flat, fronts blasted out, the far ones thinning as they go
  kick: { coneDx: 46, coneBow: -100, coneH: 22, magDx: -12, frontDx: 66, overlap: 1, spread: 1.42, wScale: 0.9, hScale: 1.05, bowAdd: 20, fade: [0, 0, 0.05, 0.15, 0.35, 0.6] },
  // rebound: cone overshoots back, fronts settle a little tight
  rebound: { coneDx: -10, coneBow: 16, magDx: 4, frontDx: 12, overlap: 0.92, spread: 0.8, wScale: 1.02 },
};

export default {
  pieces: () => build(),
  poses: () => Object.entries(POSES).map(([label, o]) => ({ label, pieces: build(o) })),
  // L2/L3 tumble over into the first fronts; the right waves are dragged in
  // toward the driver and then fired back out with overshoot, outer ones last.
  transit: vaneTransit({
    flip: [0, 0, 0, 0, 1, 0, 1, 0],
    lift: [0, 0, 0, 0, -30, 0, 30, 0],
    shrink: [0.2, 0, 0, 0, 0.25, 0, 0.25, 0],
    delay: [0, 0.22, 0, 0.16, 0.04, 0.1, 0.06, 0.06],
    over: [0, 1.1, 0, 0.9, 0, 0.7, 0, 0.5],
  }),
};
