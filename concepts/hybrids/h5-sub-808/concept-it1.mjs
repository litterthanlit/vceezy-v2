/**
 * BASS hybrid h5: "Subwoofer firing an 808 wave".
 *
 * The 3/4 woofer from the perspective finalist (heavy ")" rim + thin "(" rim,
 * sunk dust cap, ferrite can and back plate, all from one small orthographic
 * model) fires ONE huge, slow sine: an 808. The wave is a single chirped
 * brush stroke (its wavelength stretches as the pitch glides down), cut into
 * three pieces at its zero crossings but drawn seamless, so frozen it reads as
 * one continuous wave leaving the cone.
 *
 * Everything is a function of one state, so the runtime drives it per frame:
 *   push, grow, recoil   woofer: cone excursion, driver scale, axial recoil
 *   phi                  wave phase in half-cycles (only ever increases: the
 *                        wave streams OUT of the cone, one cycle per beat)
 *   amp                  wave height multiplier
 *   h0, ratio            first half-length and growth per half-cycle (glide)
 *   wmul                 stroke weight multiplier
 *   lean                 crest lean toward +x (thrown forward on the kick)
 */
import { CX, CY, buildWoofer, PLOOK, chirp, bounds } from "./core.mjs";

export const LOOK = {
  R: 205,
  alpha: 50,
  roll: 0,
  lipGap: 22, // space from the heavy rim to the wave's first tip
  wave: { n: 3, h0: 176, ratio: 1.27, amps: [104, 94, 62], wc: [68, 60, 44], base: 0.62, fat: 0.06, lean: 0, gap: 0, tipIn: 0.28, tipOut: 0.55, power: 1, attack: 0.3 },
};

export const REST = { push: 0, grow: 1, recoil: 0, phi: 0, amp: 1, h0: 1, ratio: LOOK.wave.ratio, wmul: 1, lean: 0 };

function raw(state = {}, look = LOOK) {
  const s = { ...REST, ...state };
  const wl = { ...PLOOK, R: look.R, alpha: look.alpha, roll: look.roll };
  const w = buildWoofer({ push: s.push, grow: s.grow, recoil: s.recoil }, [0, 0], wl);
  // the source rides the heavy rim's front face on the axis
  const lip = w.lipHeavy.filter(([, y]) => Math.abs(y) < 30);
  const xs = Math.max(...lip.map((p) => p[0])) + look.lipGap;
  const W = look.wave;
  const wv = chirp({
    ...W,
    xs,
    ay: 0,
    phi: s.phi,
    h0: W.h0 * s.h0,
    ratio: s.ratio,
    amps: W.amps.map((a) => a * s.amp),
    wc: W.wc.map((c) => c * s.wmul),
    lean: s.lean,
  });
  return { plate: w.plate, fer: w.fer, lipThin: w.lipThin, lipHeavy: w.lipHeavy, cap: w.cap, w0: wv.parts[0], w1: wv.parts[1], w2: wv.parts[2] };
}

/** Rest placement: bounding box centred on the logo centre. */
const restB = bounds(Object.values(raw({})));
export const OFFSET = [CX - (restB.x0 + restB.x1) / 2, CY - (restB.y0 + restB.y1) / 2];

export function build(state = {}, look = LOOK) {
  const parts = raw(state, look);
  for (const k of Object.keys(parts)) parts[k] = parts[k].map(([x, y]) => [x + OFFSET[0], y + OFFSET[1]]);
  return parts;
}

/**
 * Logo order [L0, R0, L1, R1, L2, R2, L3, R3]. The left nest "((((" turns in
 * 3D into the woofer (L0 plate, L1 ferrite, L2 thin rim, L3 cap) with R2 as
 * its heavy rim; the other right crescents R3, R1, R0 (small to large) tip
 * over a quarter-turn into the wave's half-cycles (short to long).
 */
export const ORDER = ["plate", "w2", "fer", "w1", "lipThin", "lipHeavy", "cap", "w0"];

export function pieces(state = {}) {
  const parts = build(state);
  const origin = [OFFSET[0], OFFSET[1]];
  return ORDER.map((k) => ({ outline: parts[k], origin, meta: { role: k } }));
}

// ---- hold motion -------------------------------------------------------------------
export const POSES = {
  rest: {},
  // anticipation: cone sucked in, the wave drawn back taut toward the cone
  inhale: { push: -0.35, grow: 0.96, recoil: 0.05, phi: 0.18, amp: 0.55, h0: 0.86, ratio: 1.22, wmul: 0.82, lean: -0.22 },
  // the hit: cone punches out, driver swells and kicks back, the wave fires tall, fat and tight (high pitch)
  kick: { push: 0.9, grow: 1.07, recoil: -0.12, phi: 0.8, amp: 1.38, h0: 0.82, ratio: 1.2, wmul: 1.22, lean: 0.3 },
  // the 808 glide: pitch drops, wavelength stretches out toward the edge, level decays
  glide: { push: -0.1, grow: 0.99, recoil: 0.02, phi: 1.5, amp: 0.9, h0: 0.8, ratio: 1.46, wmul: 0.92, lean: 0.16 },
};

export default {
  pieces: () => pieces(),
  poses: () => [
    { label: "rest", pieces: pieces(POSES.rest) },
    { label: "inhale", pieces: pieces(POSES.inhale) },
    { label: "KICK", pieces: pieces(POSES.kick) },
    { label: "808 glide", pieces: pieces(POSES.glide) },
  ],
};
