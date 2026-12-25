import type { MorphPiece } from "../logo-morph-data";
import { CORE7_MASKS } from "./core7-masks";
import { compileSvgPath, morphPresence, renderAffine, smoothstep } from "./mask-kit";
import { defineMorph } from "./types";

/**
 * Loop (high-craft): twin fused tape-spool / stereo-infinity monolith from
 * Nick's approved Direction D pick. Four left crescents fuse via goo into the
 * plump left circle; four right crescents fuse into the right circle. While
 * held, the two opposing carved lunar crescents counter-orbit smoothly like
 * twin stereo reels while the left and right orbs breathe in alternating phase.
 */

const CRESCENT_L_CP = compileSvgPath(CORE7_MASKS.loop.crescentL);
const CRESCENT_R_CP = compileSvgPath(CORE7_MASKS.loop.crescentR);
const [ORB_LX, ORB_LY] = CORE7_MASKS.loop.orbL;
const [ORB_RX, ORB_RY] = CORE7_MASKS.loop.orbR;

const TAU = Math.PI * 2;
const ORBIT_SPEED = TAU / 2.8; // smooth hypnotic stereo loop rotation

function sideOf(piece: MorphPiece): number {
  return Number(piece.meta?.side ?? -1);
}

interface State {
  time: number;
  orbit: number;
  side: number;
  ox: number;
  oy: number;
  scale: number;
}

export const loop = defineMorph<State>({
  fx: { goo: 0.48, swirl: 0, pull: 0.16, wobble: 0, drag: 0.22, stretch: 0.14, hang: 0.16 },
  holdMs: 3200,

  init: () => ({ time: 0, orbit: 0, side: -1, ox: ORB_LX, oy: ORB_LY, scale: 1 }),

  frame(s, _t, dt, ctx) {
    const pres = morphPresence(ctx.progress);
    if (!ctx.leaving && pres > 0.7) {
      s.time += dt;
      s.orbit += ORBIT_SPEED * dt;
    }
  },

  piece(s, f) {
    const side = sideOf(f.piece);
    s.side = side;
    s.ox = side < 0 ? ORB_LX : ORB_RX;
    s.oy = side < 0 ? ORB_LY : ORB_RY;
    // Alternating stereo L/R breathing pulse
    const act = smoothstep(0.7, 0.96, f.amt) * (f.leaving ? Math.max(0, 1 - f.leave) : 1);
    const pulse = Math.sin(s.time * 3.4 + (side < 0 ? 0 : Math.PI)) * 0.024 * act;
    s.scale = 1 + pulse;
  },

  point(s, _f, x, y, _k, out) {
    out[0] = s.ox + (x - s.ox) * s.scale;
    out[1] = s.oy + (y - s.oy) * s.scale;
  },

  cutout(s, ctx) {
    const pres = smoothstep(0.45, 0.94, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    // Counter-orbiting lunar crescents inside each orb (left clockwise, right counter-clockwise -> figure-8 stereo flow!)
    const act = smoothstep(0.68, 0.96, pres) * (ctx.leaving ? Math.max(0, 1 - ctx.leave) : 1);
    const rot = s.orbit * act;
    const scL = pres * (1 + Math.sin(s.time * 3.4) * 0.024 * act);
    const scR = pres * (1 + Math.sin(s.time * 3.4 + Math.PI) * 0.024 * act);
    return (
      renderAffine(CRESCENT_L_CP, ORB_LX, ORB_LY, scL, scL, rot) +
      renderAffine(CRESCENT_R_CP, ORB_RX, ORB_RY, scR, scR, -rot)
    );
  },

  busy: () => true,
});
