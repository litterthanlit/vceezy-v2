import { CX, CY, brush } from "../morph-kit.mjs";

/**
 * 808: a voice-assistant style wave (the classic Siri wave) — a stack of
 * sine strokes sharing one phase, each a scaled or inverted copy of the main
 * one, all pinched to nothing at both ends by the same attenuation.
 *
 *   y(x) = CY − A · att(x) · ratio · sin(F·x − phase),   x ∈ [−2, 2]
 *   att(x) = (K / (K + x⁴))^K
 *
 * One crescent becomes each stroke. The main stroke is heavy and solid; the
 * others are lighter and fainter (opacity rides in meta), so the stack reads
 * as one wave with depth. The runtime behaviour (src/components/icons/morphs/
 * sub808.ts) rebuilds every stroke each frame from these numbers with a live
 * amplitude, frequency and phase — an 808 hit spikes the amplitude and glides
 * the frequency down — and mirrors `stroke` below to do it. It checks in
 * development that its rebuild reproduces these outlines at rest.
 */
export const WAVE = {
  half: 640, // x ∈ [−2, 2] spans CX ± half
  A: 175, // amplitude of the main stroke (logo units) at rest
  F: 4.2, // cycles: radians per unit of x
  phase: 0,
  K: 4, // attenuation sharpness (the classic Siri wave's)
  power: 0.3, // stroke weight profile along its length: nearly even, needle tips
};

/**
 * Strokes in logo piece order [L0, R0, L1, R1, L2, R2, L3, R3]:
 * ratio (amplitude × and sign), weight (logo units), opacity.
 */
export const STROKES = [
  { ratio: 1, w: 30, op: 1 }, // the voice
  { ratio: -0.5, w: 14, op: 0.45 },
  { ratio: 0.62, w: 18, op: 0.7 },
  { ratio: -0.22, w: 11, op: 0.3 },
  { ratio: 0.32, w: 13, op: 0.5 },
  { ratio: -0.8, w: 16, op: 0.55 },
  { ratio: 0.14, w: 10, op: 0.3 },
  { ratio: -0.12, w: 10, op: 0.25 },
];

/** Centre-line samples per stroke (the runtime mirrors this). */
export const STEPS = 200;

/** One stroke's outline for wave parameters P. */
export function stroke(P, { ratio, w }) {
  const centre = [];
  for (let j = 0; j <= STEPS; j++) {
    const x = -2 + (4 * j) / STEPS;
    const att = (P.K / (P.K + x ** 4)) ** P.K;
    centre.push([CX + (x * P.half) / 2, CY - P.A * att * ratio * Math.sin(P.F * x - P.phase)]);
  }
  return brush(centre, (s) => w * Math.sin(Math.PI * s) ** P.power);
}

export default function sub808() {
  return STROKES.map((st) => ({
    outline: stroke(WAVE, st),
    origin: [CX, CY],
    meta: { ...WAVE, ...st },
  }));
}
