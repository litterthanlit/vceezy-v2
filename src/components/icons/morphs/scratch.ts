import type { MorphPiece } from "../logo-morph-data";
import { CORE7_MASKS } from "./core7-masks";
import { CENTER, clamp01 } from "./fx";
import { compileSvgPath, morphPresence, renderAffine, smoothstep } from "./mask-kit";
import { defineMorph } from "./types";

/**
 * Scratch (high-craft): exact traced diagonally sheared heavy black vinyl
 * disc from the approved brainstorm sheet, with its 6 razor-thin curved white
 * specular groove cuts moving rigidly with each sheared half through a snappy
 * DJ baby-scratch rhythm ("wicka-wicka-pull").
 */

const [CX] = CENTER;
const CY = 288;
const TILT = (-22 * Math.PI) / 180;
const COS = Math.cos(TILT);
const SIN = Math.sin(TILT);

const LEFT_GROOVES_CP = CORE7_MASKS.scratch.leftGrooves.map(compileSvgPath);
const RIGHT_GROOVES_CP = CORE7_MASKS.scratch.rightGrooves.map(compileSvgPath);
const SPINDLE_CP = compileSvgPath(CORE7_MASKS.scratch.spindle);

interface PieceMeta {
  side: number;
}

const cache = new WeakMap<MorphPiece, PieceMeta>();

function metaOf(piece: MorphPiece): PieceMeta {
  let m = cache.get(piece);
  if (m) return m;
  m = { side: Number(piece.meta?.side ?? -1) };
  cache.set(piece, m);
  return m;
}

/** Closed-form DJ baby-scratch curve over a 1.6s bar: double flick + long drag. */
function scratchCurve(time: number): { shear: number; rock: number } {
  const u = (time % 1.6) / 1.6;
  if (u < 0.22) {
    const s = Math.sin((u / 0.22) * Math.PI * 2);
    return { shear: s * 20, rock: s * 0.08 };
  }
  if (u < 0.44) {
    const s = Math.sin(((u - 0.22) / 0.22) * Math.PI * 2);
    return { shear: s * 24, rock: s * 0.095 };
  }
  if (u > 0.58 && u < 0.92) {
    const s = Math.sin(((u - 0.58) / 0.34) * Math.PI);
    return { shear: -s * 30, rock: -s * 0.11 };
  }
  return { shear: 0, rock: 0 };
}

interface State {
  time: number;
  shear: number;
  rock: number;
  rockCos: number;
  rockSin: number;
  dx: number;
  dy: number;
}

export const scratch = defineMorph<State>({
  fx: { goo: 0.36, swirl: 0, pull: 0.12, wobble: 0, drag: 0.18, stretch: 0.12, hang: 0.14 },
  holdMs: 3200,

  init: () => ({ time: 0, shear: 0, rock: 0, rockCos: 1, rockSin: 0, dx: 0, dy: 0 }),

  frame(s, _t, dt, ctx) {
    const pres = morphPresence(ctx.progress);
    if (!ctx.leaving && pres > 0.72) s.time += dt;
    const env = smoothstep(0.65, 0.95, pres) * (ctx.leaving ? Math.max(0, 1 - ctx.leave) : 1);
    const { shear, rock } = scratchCurve(s.time);
    s.shear = shear * env;
    s.rock = rock * env;
    s.rockCos = Math.cos(s.rock);
    s.rockSin = Math.sin(s.rock);
  },

  piece(s, f) {
    const m = metaOf(f.piece);
    const shift = s.shear * m.side;
    s.dx = -SIN * shift;
    s.dy = COS * shift;
  },

  point(s, _f, x, y, _k, out) {
    const ux = x - CX;
    const uy = y - CY;
    out[0] = CX + ux * s.rockCos - uy * s.rockSin + s.dx;
    out[1] = CY + ux * s.rockSin + uy * s.rockCos + s.dy;
  },

  cutout(s, ctx) {
    const pres = smoothstep(0.42, 0.94, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    // Rigidly move the 3 left hairline grooves with left half, 3 right grooves with right half
    const lShift = -s.shear;
    const rShift = s.shear;
    let d = "";
    for (let i = 0; i < LEFT_GROOVES_CP.length; i++) {
      d += renderAffine(LEFT_GROOVES_CP[i], CX, CY, pres, pres, s.rock, -SIN * lShift, COS * lShift);
    }
    for (let i = 0; i < RIGHT_GROOVES_CP.length; i++) {
      d += renderAffine(RIGHT_GROOVES_CP[i], CX, CY, pres, pres, s.rock, -SIN * rShift, COS * rShift);
    }
    return d;
  },

  detail(s, ctx) {
    const pres = smoothstep(0.48, 0.95, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    return renderAffine(SPINDLE_CP, CX, CY, pres, pres, s.rock);
  },

  detailOpacity(_s, ctx) {
    return clamp01(smoothstep(0.48, 0.9, morphPresence(ctx.progress)));
  },

  busy: () => true,
});
