import type { MorphPiece } from "../logo-morph-data";
import { CORE7_MASKS } from "./core7-masks";
import { need } from "./dots";
import { clamp01 } from "./fx";
import { compileSvgPath, morphPresence, renderAffine, smoothstep } from "./mask-kit";
import { defineMorph } from "./types";

/**
 * Woofer (high-craft): exact traced deep subwoofer cone cradled by outer
 * VCEEZY crescents. Plays a ~115 bpm kick groove (BOOM . . ba BOOM . . ta):
 * the dust cap, exact traced specular gloss cutout, and exact inner funnel
 * step punch upward toward the viewer with ~15% spring overshoot while the
 * outer VCEEZY crescents breathe on the booms.
 */

const INNER_STEP_CP = compileSvgPath(CORE7_MASKS.woofer.innerStep);
const GLOSS_CP = compileSvgPath(CORE7_MASKS.woofer.gloss);
const [DOME_OX, DOME_OY] = CORE7_MASKS.woofer.domeOrigin;
const [INNER_OX, INNER_OY] = CORE7_MASKS.woofer.innerOrigin;

const STEP = 0.26;
const PATTERN = [1, 0, 0, 0.55, 0.9, 0, 0, 0.3];
const BOOM = 0.9;
const DROP = 0.14;
const ARRIVED = 0.92;

const ATTACK = 0.034;
const FREQ = 2 * Math.PI * 5;
const DAMP = 19;
const RUNG = 0.34;

function punch(a: number) {
  if (a <= 0 || a >= RUNG) return 0;
  if (a < ATTACK) return Math.sin((Math.PI / 2) * (a / ATTACK));
  const t = a - ATTACK;
  return Math.exp(-DAMP * t) * (Math.cos(FREQ * t) + (DAMP / FREQ) * Math.sin(FREQ * t));
}

const RISE = [2, 10, 22, 34];
const GROW = [0.014, 0.018, 0.036, 0.068];
const LAG = 0.012;

interface RingInfo {
  ring: number;
  ox: number;
  oy: number;
}

const cache = new WeakMap<MorphPiece, RingInfo>();

function ringOf(piece: MorphPiece): RingInfo {
  let d = cache.get(piece);
  if (d) return d;
  d = { ring: need(piece.meta, "ring", "woofer"), ox: piece.origin[0], oy: piece.origin[1] };
  cache.set(piece, d);
  return d;
}

interface State {
  c: number;
  on: boolean;
  leaving: boolean;
  d: RingInfo | null;
  k: number;
  rise: number;
  domeRise: number;
  domeScale: number;
  innerRise: number;
  innerScale: number;
}

const stepAt = (c: number) => Math.floor((c - DROP) / STEP);
const hitAt = (j: number) => DROP + j * STEP;

function coneResponse(c: number, lag: number): number {
  const t = c - lag;
  let v = 0;
  for (let j = Math.max(0, stepAt(t - RUNG)); j <= stepAt(t); j++) {
    const amp = PATTERN[j % PATTERN.length];
    if (amp) v += amp * punch(t - hitAt(j));
  }
  return v;
}

export const woofer = defineMorph<State>({
  fx: false,
  holdMs: 2800,

  init: () => ({
    c: 0,
    on: false,
    leaving: false,
    d: null,
    k: 1,
    rise: 0,
    domeRise: 0,
    domeScale: 1,
    innerRise: 0,
    innerScale: 1,
  }),

  onEnter(s) {
    s.leaving = false;
  },

  onLeave(s) {
    s.leaving = true;
  },

  frame(s, _t, dt, ctx) {
    const pres = morphPresence(ctx.progress);
    if (!s.on && !ctx.leaving && pres >= ARRIVED) s.on = true;
    if (s.on) s.c += dt;
    const active = s.on && !ctx.leaving ? pres : pres * Math.max(0, 1 - ctx.leave);
    const eDome = coneResponse(s.c, 0) * active;
    const eInner = coneResponse(s.c, LAG * 0.6) * active;
    s.domeRise = RISE[3] * eDome;
    s.domeScale = 1 + GROW[3] * eDome;
    s.innerRise = 27 * eInner;
    s.innerScale = 1 + 0.048 * eInner;
  },

  piece(s, f) {
    const d = (s.d = ringOf(f.piece));
    const r = d.ring;
    const active = s.on ? f.amt * (f.leaving ? Math.max(0, 1 - f.leave) : 1) : 0;
    const e = coneResponse(s.c, (3 - r) * LAG) * active;
    const boomBoost = r === 0 && e > 0 ? (PATTERN[Math.max(0, stepAt(s.c)) % PATTERN.length] >= BOOM ? 0.022 * e : 0) : 0;
    s.k = 1 + GROW[r] * e + boomBoost;
    s.rise = RISE[r] * e;
  },

  point(s, _f, x, y, _k, out) {
    const d = s.d!;
    out[0] = d.ox + (x - d.ox) * s.k;
    out[1] = d.oy + (y - d.oy) * s.k - s.rise;
  },

  cutout(s, ctx) {
    const pres = smoothstep(0.45, 0.92, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    return renderAffine(GLOSS_CP, DOME_OX, DOME_OY, s.domeScale * pres, s.domeScale * pres, 0, 0, -s.domeRise);
  },

  detail(s, ctx) {
    const pres = smoothstep(0.42, 0.94, morphPresence(ctx.progress));
    if (pres <= 0.01) return "";
    const sc = s.innerScale * (0.85 + 0.15 * pres);
    return renderAffine(INNER_STEP_CP, INNER_OX, INNER_OY, sc, sc, 0, 0, -s.innerRise);
  },

  detailOpacity(_s, ctx) {
    return clamp01(smoothstep(0.45, 0.9, morphPresence(ctx.progress)));
  },

  busy: () => true,
});
