import { CX, CY, brush, arc, swell } from "../morph-kit.mjs";

/**
 * Bass: a front-on woofer — a solid dust cap inside a heavy surround — plus
 * two shockwaves that sit hidden inside the surround until a kick tears them
 * off (motion lives in src/components/icons/morphs/bass.ts).
 *
 * The outer logo crescents become the shockwaves: going in, the logo's waves
 * are swallowed by the speaker; coming out, the speaker fires them back as
 * the logo.
 */

const C = [CX, CY];
const CAP_R = 78;
const SURROUND_R = 156;
const SURROUND_W = 54;
const WAVE_W = [52, 46]; // [L1/R1, L0/R0]; both fit inside the surround

/** Flat width profile with short tapered ends (hidden in the partner half's overlap). */
const plateau = (max, tau) => (s) => max * Math.min(1, s / tau, (1 - s) / tau) ** 0.55;

/** Half ring around C facing `side` (0 = right, 180 = left), running `over`° past each pole. */
const halfRing = (r, side, over, width) => brush(arc(C, r, side - 90 - over, side + 90 + over, 180), width);

/** Half disc facing `side`, bulged a few degrees past the poles so the halves overlap. */
const halfDisc = (r, side) => arc(C, r, side - 96, side + 96, 120);

export default function bass() {
  // Surround halves overlap well past their taper, so the ring reads seamless.
  const surround = (side) => halfRing(SURROUND_R, side, 24, plateau(SURROUND_W, 0.06));
  // Shockwaves get the logo's swell (pointed tips) so they open into crescents in flight.
  const wave = (side, slot) => halfRing(SURROUND_R, side, 8, swell(WAVE_W[slot], 0, 0.5));
  const ring = (role, side, extra) => ({ origin: C, meta: { role, side, r: SURROUND_R, ...extra } });

  return [
    { outline: wave(180, 1), ...ring("wave", 180, { slot: 1 }) }, // L0
    { outline: wave(0, 1), ...ring("wave", 0, { slot: 1 }) }, // R0
    { outline: wave(180, 0), ...ring("wave", 180, { slot: 0 }) }, // L1
    { outline: wave(0, 0), ...ring("wave", 0, { slot: 0 }) }, // R1
    { outline: surround(180), ...ring("surround", 180) }, // L2
    { outline: surround(0), ...ring("surround", 0) }, // R2
    { outline: halfDisc(CAP_R, 180), origin: C, meta: { role: "cap" } }, // L3
    { outline: halfDisc(CAP_R, 0), origin: C, meta: { role: "cap" } }, // R3
  ];
}
