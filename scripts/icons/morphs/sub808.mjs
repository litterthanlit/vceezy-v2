import { CX, CY, brush } from "../morph-kit.mjs";

/**
 * 808: a voice-assistant style wave (the Siri wave) — a stack of sine strokes
 * pinched to nothing at both ends by one shared attenuation, each with its own
 * amplitude, frequency and phase offset so they weave through each other.
 *
 *   y(x) = CY − A · ratio · att(x) · sin(F · f · x − phase − off),   x ∈ [−2, 2]
 *   att(x) = (K / (K + x⁴))^K
 *
 * Each ring of the logo becomes one stroke (its left and right crescents merge
 * into it), all in solid ink: depth comes from weight and amplitude alone. The
 * outer ring is the heavy main stroke, the inner rings lighter companions that
 * swing less. A is the main stroke's height at the top of a boom, kept well
 * inside the logo's own height.
 *
 * The runtime behaviour (src/components/icons/morphs/sub808.ts) rebuilds every
 * stroke each frame from these numbers with live amplitude, frequency and
 * phase, and mirrors `stroke` below to do it. It checks in development that
 * its rebuild reproduces these outlines at rest.
 */
export const WAVE = {
  half: 640, // x ∈ [−2, 2] spans CX ± half
  A: 96, // amplitude of the main stroke (logo units) at the top of a boom
  F: 4.2, // cycles: radians per unit of x
  phase: 0,
  K: 4, // attenuation sharpness (the classic Siri wave's)
  power: 0.9, // stroke weight profile along its length: full mid-wave, thin where it lies flat
};

/**
 * One stroke per logo ring, outermost first: ratio (amplitude × and sign),
 * weight w (logo units), frequency × f, phase offset off (rad).
 */
export const VOICES = [
  { ratio: 1, w: 26, f: 1, off: 0 }, // the voice
  { ratio: -0.68, w: 14, f: 1.06, off: 0.4 },
  { ratio: 0.46, w: 11, f: 0.94, off: -0.45 },
  { ratio: -0.28, w: 9, f: 1.1, off: 0.7 },
];

/** Centre-line samples per stroke (the runtime mirrors this). */
export const STEPS = 200;

/** One stroke's outline for wave parameters P. */
export function stroke(P, { ratio, w, f, off }) {
  const centre = [];
  for (let j = 0; j <= STEPS; j++) {
    const x = -2 + (4 * j) / STEPS;
    const att = (P.K / (P.K + x ** 4)) ** P.K;
    centre.push([CX + (x * P.half) / 2, CY - P.A * ratio * att * Math.sin(P.F * f * x - P.phase - off)]);
  }
  return brush(centre, (s) => w * Math.sin(Math.PI * s) ** P.power);
}

/** Pieces [L0, R0, L1, R1, …]: both crescents of ring i >> 1 become its stroke. */
export default function sub808() {
  return Array.from({ length: 8 }, (_, i) => {
    const voice = VOICES[i >> 1];
    return { outline: stroke(WAVE, voice), origin: [CX, CY], meta: { ...WAVE, ...voice } };
  });
}
