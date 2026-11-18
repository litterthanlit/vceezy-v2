import { CX, CY } from "../morph-kit.mjs";
import { K, TOP, ring } from "./plane.mjs";

/**
 * Disc: each pair of crescents closes into one ring of a flat disc lying on
 * the logo's ground plane. The gaps left between the crescent tips, at the
 * top and bottom, are what the runtime sweeps round as the disc spins.
 *
 * Rings, outermost first: [radius, width seen flat-on]. Each piece's `meta`
 * carries its ring (0 = outermost), radius, the plane's squash `k` and the
 * angle the piece spans (`a0`, `a1`), so the runtime can turn it in the plane.
 */
export const RINGS = [
  [578, 94],
  [422, 86],
  [276, 74],
  [136, 60],
];

/** Gap at each tip, as arc length on the flat disc (logo units). */
const GAP = 34;

export default function disc() {
  return RINGS.flatMap(([rx, W], r) => {
    const g = GAP / rx;
    const a0 = TOP - g;
    const a1 = TOP - Math.PI + g;
    const meta = { ring: r, rx, k: K };
    return [-1, 1].map((side) => ({
      outline: ring([CX, CY], rx, W, a0, a1, [0.45, 0.45], side > 0),
      origin: [CX, CY],
      meta: { ...meta, side },
    }));
  });
}
