/**
 * Large-format VCEEZY graphics built from the same crescent primitive.
 */
import { lunePair } from "./geometry.mjs";

/**
 * Signal field — the logo extended outward, ring by ring, for hero and
 * section backgrounds. 1200×600, centred. Rings flatten and thicken as they
 * travel, the way the logo's outer arcs do.
 * Returns one entry per ring, innermost first: [leftPath, rightPath].
 */
export function signalField({ rings = 7 } = {}) {
  const c = [600, 300];
  return Array.from({ length: rings }, (_, i) => {
    const k = i / (rings - 1); // 0 inner -> 1 outer
    const r = 84 + k * 486;
    const s = 46 + k * 200;
    const t = 16 + k * 30;
    const phi = 74 - k * 10;
    return lunePair({ c, r, s, t, phi });
  });
}
