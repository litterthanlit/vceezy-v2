import type { MorphPiece } from "../logo-morph-data";
import { morphPresence, smoothstep } from "./mask-kit";
import { defineMorph } from "./types";

/**
 * Play: ultra-bold monolithic wave-cut play capsule. The 8 VCEEZY crescents
 * magnetically weld via a subtle liquid-metal goo transit into 3 chunky
 * solid-ink slices separated by 2 parallel forward-sweeping white crescent
 * cuts. While held, a crisp 112 bpm forward signal pulse ripples left-to-right
 * across Chunk 0 → Chunk 1 → Chunk 2.
 */

const PERIOD = 60 / 112; // ~0.536s per beat (112 bpm)
const LAG = 0.068; // wave propagation delay between chunks

function chunkOf(piece: MorphPiece): number {
  return Number(piece.meta?.chunk ?? 0);
}

/** Crisp forward surge impulse for age `a` in [0, PERIOD). */
function surge(a: number): number {
  if (a < 0) return 0;
  const u = a % PERIOD;
  const attack = 0.065;
  if (u < attack) return Math.sin((Math.PI / 2) * (u / attack));
  const decay = u - attack;
  return Math.exp(-11 * decay) * Math.cos(14 * decay);
}

interface State {
  time: number;
  dx: number;
  sx: number;
  ox: number;
  oy: number;
}

export const play = defineMorph<State>({
  fx: { goo: 0.48, swirl: 0, pull: 0.16, wobble: 0, drag: 0.24, stretch: 0.16, hang: 0.18 },
  holdMs: 2800,

  init: () => ({ time: 0, dx: 0, sx: 1, ox: 667, oy: 288 }),

  frame(s, _t, dt, ctx) {
    const pres = morphPresence(ctx.progress);
    if (!ctx.leaving && pres > 0.72) s.time += dt;
  },

  piece(s, f) {
    const ch = chunkOf(f.piece);
    const active = smoothstep(0.75, 0.96, f.amt) * (f.leaving ? Math.max(0, 1 - f.leave) : 1);
    const e = active > 0 ? surge(s.time - ch * LAG) * active : 0;
    // Forward surge grows slightly toward the arrowhead tip (24 → 30 → 38 logo units)
    const amp = ch === 0 ? 22 : ch === 1 ? 30 : 38;
    s.dx = e * amp;
    s.sx = 1 + e * 0.025;
    s.ox = f.piece.origin[0];
    s.oy = f.piece.origin[1];
  },

  point(s, _f, x, y, _k, out) {
    out[0] = s.ox + (x - s.ox) * s.sx + s.dx;
    out[1] = y;
  },

  busy: () => true,
});
