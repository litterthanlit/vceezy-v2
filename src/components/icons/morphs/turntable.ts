import type { MorphPiece } from "../logo-morph-data";
import { CORE7_MASKS } from "./core7-masks";
import { need } from "./dots";
import { CENTER, clamp01 } from "./fx";
import { compileSvgPath, ellipsePath, morphPresence, polyPath, renderAffine, smoothstep } from "./mask-kit";
import { defineMorph } from "./types";

/**
 * Turntable (high-craft): exact traced outer VCEEZY cradle frames three
 * K=0.54 vinyl groove rings spinning clockwise at 33⅓ rpm with subtle analog
 * wow beneath a sleek beveled tonearm blade and exact traced center spindle.
 */

const [CX] = CENTER;
const K = 0.54;
const TAU = Math.PI * 2;
const OMEGA = TAU / 1.8; // 33⅓ rpm
const WOW = 0.035;

const SPINDLE_CP = compileSvgPath(CORE7_MASKS.turntable.spindle);

interface PieceCache {
  spin: boolean;
  k: number;
  cy: number;
  flat: Float64Array;
}

const cache = new WeakMap<MorphPiece, PieceCache>();

function infoOf(piece: MorphPiece): PieceCache {
  let c = cache.get(piece);
  if (c) return c;
  const k = need(piece.meta, "k", "turntable");
  const cy = need(piece.meta, "cy", "turntable");
  const spin = Boolean(piece.meta?.spin);
  const pts = piece.pts;
  const flat = new Float64Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) {
    flat[i] = pts[i] - CX;
    flat[i + 1] = (pts[i + 1] - cy) / k;
  }
  c = { spin, k, cy, flat };
  cache.set(piece, c);
  return c;
}

interface State {
  angle: number;
  speed: number;
  info: PieceCache | null;
  cos: number;
  sin: number;
}

/** Tapered beveled tonearm quad from pivot A to stylus tip B. */
function taperedArm(ax: number, ay: number, bx: number, by: number, wA: number, wB: number): [number, number][] {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return [
    [ax + nx * wA, ay + ny * wA],
    [bx + nx * wB, by + ny * wB],
    [bx - nx * wB, by - ny * wB],
    [ax - nx * wA, ay - ny * wA],
  ];
}

export const turntable = defineMorph<State>({
  fx: false,
  holdMs: 3200,

  init: () => ({ angle: 0, speed: 0, info: null, cos: 1, sin: 0 }),

  frame(s, _t, dt, ctx) {
    const pres = morphPresence(ctx.progress);
    const targetSpeed = !ctx.leaving && pres > 0.72 ? OMEGA : 0;
    const rate = targetSpeed > s.speed ? 3.5 : 5.0;
    s.speed += (targetSpeed - s.speed) * (dt ? 1 - Math.exp(-dt * rate) : 0);
    s.angle += s.speed * (1 + WOW * Math.sin(s.angle)) * dt;
  },

  piece(s, f) {
    const info = (s.info = infoOf(f.piece));
    if (!info.spin) {
      s.cos = 1;
      s.sin = 0;
      return;
    }
    const a = s.angle * smoothstep(0.45, 0.92, f.amt);
    s.cos = Math.cos(a);
    s.sin = Math.sin(a);
  },

  point(s, _f, x, y, k, out) {
    const info = s.info!;
    if (!info.spin || (s.cos === 1 && s.sin === 0)) {
      out[0] = x;
      out[1] = y;
      return;
    }
    const i = k * 2;
    const ux = info.flat[i];
    const uy = info.flat[i + 1];
    out[0] = CX + ux * s.cos - uy * s.sin;
    out[1] = info.cy + (ux * s.sin + uy * s.cos) * info.k;
  },

  cutout(s, ctx) {
    const pres = smoothstep(0.38, 0.92, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    const track = Math.sin(s.angle * 2) * 3.0 * pres;
    // Sleek diagonal tonearm halo flush with the upper-left curve (preserving the outer left crescent)
    const ax = 398;
    const ay = 112;
    const bx = 626 + (ax - 626) * (1 - pres);
    const by = 264 + track + (ay - 264) * (1 - pres);
    const halo = polyPath(taperedArm(ax - 22, ay - 14, bx + 8, by + 5, 36 * pres, 17 * pres));
    const spindleClear = ellipsePath(673, 288, 76 * pres, 76 * K * pres);
    return halo + spindleClear;
  },

  detail(s, ctx) {
    const pres = smoothstep(0.46, 0.96, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    const track = Math.sin(s.angle * 2) * 3.0 * pres;
    const ax = 408;
    const ay = 118;
    const bx = 620 + (ax - 620) * (1 - pres);
    const by = 260 + track + (ay - 260) * (1 - pres);
    const arm = polyPath(taperedArm(ax, ay, bx, by, 18 * pres, 5.5 * pres));
    const spindle = renderAffine(SPINDLE_CP, 673, 288, pres);
    return arm + spindle;
  },

  detailOpacity(_s, ctx) {
    return clamp01(smoothstep(0.44, 0.88, morphPresence(ctx.progress)));
  },

  busy: () => true,
});
