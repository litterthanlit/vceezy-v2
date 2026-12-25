import { CX, flattenPath } from "../morph-kit.mjs";
import { CORE7 } from "./core7-traced.mjs";

/**
 * Turntable (high-craft): exact traced VCEEZY outer cradle crescents from the
 * approved brainstorm artwork framing three concentric tilted vinyl groove
 * rings (K = 0.54, rich flank-to-hairline tapering matched pixel-for-pixel to
 * the brainstorm platter) that spin smoothly at 33⅓ rpm beneath the beveled
 * tonearm and exact traced center spindle.
 */

export const TURNTABLE_CY = 288;
export const TURNTABLE_K = 0.54;
const TOP = -Math.PI / 2;

function vinylArc(rx, W, a0, a1, tip = [0.14, 0.14], n = 140) {
  const edge = (sign) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const s = i / n;
      const a = a0 + (a1 - a0) * s;
      // Optical vinyl highlight taper: thick on horizontal flanks, gracefully thinning toward tips
      const flank = 0.45 + 0.55 * Math.abs(Math.cos(a)) ** 0.7;
      const endT = Math.min(
        tip[0] + (1 - tip[0]) * Math.min(1, s / 0.16) ** 0.75,
        tip[1] + (1 - tip[1]) * Math.min(1, (1 - s) / 0.16) ** 0.75
      );
      const r = rx + (sign * W * flank * endT) / 2;
      return [CX + r * Math.cos(a), TURNTABLE_CY + r * TURNTABLE_K * Math.sin(a)];
    });
  return [...edge(1), ...edge(-1).reverse()];
}

// Radii & staggered gap phases measured directly from the brainstorm turntable platter
const GROOVES = [
  { rx: 320, W: 54, gTop: 0.28, gBot: 0.34, phase: 0.12 },
  { rx: 226, W: 48, gTop: 0.32, gBot: 0.28, phase: -0.45 },
  { rx: 136, W: 42, gTop: 0.36, gBot: 0.34, phase: 0.55 },
];

export default function turntable() {
  const pieces = [
    // L0 / R0: exact traced outer VCEEZY cradle crescents
    {
      outline: flattenPath(CORE7.turntable.cradleL),
      origin: [CX, TURNTABLE_CY],
      meta: { ring: 0, k: TURNTABLE_K, cy: TURNTABLE_CY, spin: false, side: -1 },
    },
    {
      outline: flattenPath(CORE7.turntable.cradleR),
      origin: [CX, TURNTABLE_CY],
      meta: { ring: 0, k: TURNTABLE_K, cy: TURNTABLE_CY, spin: false, side: 1 },
    },
  ];

  // L1/R1, L2/R2, L3/R3: 3 concentric spinning vinyl groove pairs
  GROOVES.forEach((cfg, idx) => {
    const r = idx + 1;
    const leftA0 = TOP - cfg.gTop + cfg.phase;
    const leftA1 = TOP - Math.PI + cfg.gBot + cfg.phase;
    const rightA0 = TOP + cfg.gTop + cfg.phase;
    const rightA1 = TOP + Math.PI - cfg.gBot + cfg.phase;
    pieces.push(
      {
        outline: vinylArc(cfg.rx, cfg.W, leftA0, leftA1),
        origin: [CX, TURNTABLE_CY],
        meta: { ring: r, rx: cfg.rx, k: TURNTABLE_K, cy: TURNTABLE_CY, spin: true, side: -1 },
      },
      {
        outline: vinylArc(cfg.rx, cfg.W, rightA0, rightA1),
        origin: [CX, TURNTABLE_CY],
        meta: { ring: r, rx: cfg.rx, k: TURNTABLE_K, cy: TURNTABLE_CY, spin: true, side: 1 },
      }
    );
  });

  return pieces;
}
