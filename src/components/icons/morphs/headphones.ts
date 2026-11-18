import type { MorphPiece } from "../logo-morph-data";
import { need } from "./dots";
import { outlineStats } from "./fx";
import { defineMorph } from "./types";

const N = 128;
const TAU = Math.PI * 2;

// ---- the beat -----------------------------------------------------------------------
// Times are seconds on the beat clock, which starts once every piece has
// landed. Beat j lands at DROP + j × BEAT and everything it moves is an
// analytic response of the clock, so the motion can't jitter.

const BEAT = 60 / 112;
/** The first beat, this long after the headphones land. */
const DROP = 0.12;
/** The beat only starts once every piece is this far into the morph. */
const ARRIVED = 0.94;

/**
 * A beat as the headphones feel it, `a` s after it lands: in over ATTACK,
 * then a spring back damped short of critical, so it settles with one small
 * dip past rest and has rung out (RUNG) well before the next beat.
 */
const ATTACK = 0.045;
const FREQ = TAU * 4;
const DAMP = 16;
const RUNG = 0.42;
function thump(a: number) {
  if (a <= 0 || a >= RUNG) return 0;
  if (a < ATTACK) return Math.sin((Math.PI / 2) * (a / ATTACK));
  const t = a - ATTACK;
  return Math.exp(-DAMP * t) * (Math.cos(FREQ * t) + (DAMP / FREQ) * Math.sin(FREQ * t));
}

/** Stereo: beats alternate left, right; the other side plays at this share. */
const SOFT = 0.55;
/** How far the cups squeeze toward their own centre on a full beat (share of their size). */
const CUP_SQUEEZE = 0.07;
/** How far the top of the headband lifts on a beat (logo units); its ends stay seated on the cups. */
const BAND_FLEX = 14;
/**
 * How far the little logo's crescents step outward on a full beat (logo
 * units), by ring [outer, inner]: the inner ring moves first and less, so it
 * never closes the gap to the outer one before that moves too...
 */
const NOTE_PUSH = [20, 11];
/** ...the outer ring this long after the inner, like the logo's own inner-first reveal. */
const RIPPLE = 0.06;

// ---- transit ------------------------------------------------------------------------
// The inner pairs shrink straight into the little logo and the next pair
// rounds into the cups, both plain lerps. The headband halves travel round
// the arch's centre instead (angle and radius each lerp, on the arch's
// ellipse made round), so the outer crescents swing up into the band rather
// than squeezing through a lumpy in-between.

type Part =
  /** Arch centre and the y-scale that makes it round; the band's top and bottom (for the flex); per point, where it starts in polar coordinates, unwound to the nearer turn of where it lands. */
  | { role: "band"; cx: number; cy: number; sy: number; top: number; bottom: number; fa: Float64Array; fr: Float64Array }
  | { role: "cup"; side: number; cx: number; cy: number }
  | { role: "note"; side: number; lag: number; push: number };

const cache = new WeakMap<MorphPiece, Part>();

function partOf(piece: MorphPiece, logo: readonly number[]): Part {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const pts = piece.pts;
  if (m?.role === "band") {
    const cx = need(m, "cx", "headphones");
    const cy = need(m, "cy", "headphones");
    const sy = need(m, "rx", "headphones") / need(m, "ry", "headphones");
    const fa = new Float64Array(N);
    const fr = new Float64Array(N);
    let top = Infinity;
    let bottom = -Infinity;
    for (let k = 0; k < N; k++) {
      const y = pts[2 * k + 1];
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      const land = Math.atan2((y - cy) * sy, pts[2 * k] - cx);
      const lx = logo[2 * k] - cx;
      const ly = (logo[2 * k + 1] - cy) * sy;
      const a = Math.atan2(ly, lx);
      fa[k] = a + TAU * Math.round((land - a) / TAU);
      fr[k] = Math.hypot(lx, ly);
    }
    d = { role: "band", cx, cy, sy, top, bottom, fa, fr };
  } else if (m?.role === "cup") {
    const [cx, cy] = outlineStats(pts);
    d = { role: "cup", side: need(m, "side", "headphones"), cx, cy };
  } else {
    const inner = need(m, "ring", "headphones") - 2;
    d = { role: "note", side: need(m, "side", "headphones"), lag: (1 - inner) * RIPPLE, push: NOTE_PUSH[inner] };
  }
  cache.set(piece, d);
  return d;
}

// ---- state --------------------------------------------------------------------------

interface State {
  /** Beat clock (s), and whether it has started. */
  c: number;
  on: boolean;
  leaving: boolean;
  /** Last beat allowed to land, and the beats skipped while heading home before a re-entry. */
  stop: number;
  mute: [number, number];
  release: (() => void) | null;
  releaseAt: number;
  // per piece, set in piece()
  d: Part | null;
  /** Cup: its scale about its centre. Band: how far its top lifts. Note: how far it steps out. */
  g: number;
}

const beatAt = (c: number) => Math.floor((c - DROP) / BEAT);

/** The latest beat as felt `lag` s after it lands, on `side` (0 = both). */
function felt(s: State, lag: number, side: number) {
  const c = s.c - lag;
  const j = beatAt(c);
  if (j < 0 || j > s.stop || (j >= s.mute[0] && j <= s.mute[1])) return 0;
  // even beats (the first, third…) lean left
  const lean = j % 2 ? 1 : -1;
  const amp = side === 0 ? (1 + SOFT) / 2 : side === lean ? 1 : SOFT;
  return amp * thump(c - (DROP + j * BEAT));
}

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

/**
 * Headphones: listening to a track on VCEEZY. The outer crescents swing up
 * into the headband, the next pair rounds into the ear cups and the inner
 * pairs shrink to a little logo playing between them.
 *
 * Once landed it plays a steady 112 bpm. On every beat the cups give a small
 * thump (squeezing toward their own centre and springing back), the headband
 * flexes up, and the little logo pulses outward ring by ring, inner first.
 * Beats alternate a light stereo lean: the first leans left, the next right.
 * Out, a natural exit lets the beat ring out first; interrupted, the beat
 * stops where it is and rings out while everything opens back into the logo.
 */
export const headphones = defineMorph<State>({
  spring: { stiffness: 170, damping: 19 },
  leaveSpring: { stiffness: 230, damping: 24 },
  stagger: 0.07,
  // Out, the band and cups go nearly together, so the band swings down outside the cups instead of the cups crossing it.
  leaveStagger: 0.03,
  // Minimum hold; beforeLeave then lets the last beat ring out.
  holdMs: 2400,

  init: () => ({ c: 0, on: false, leaving: false, stop: Infinity, mute: [Infinity, -Infinity], release: null, releaseAt: Infinity, d: null, g: 0 }),

  onEnter(s) {
    // Re-entered while heading home (state kept): the beat picks up on the grid from the next one.
    if (!s.leaving) return;
    s.leaving = false;
    const resume = beatAt(s.c) + 1;
    if (s.stop !== Infinity && resume > s.stop + 1) s.mute = [s.stop + 1, resume - 1];
    s.stop = Infinity;
  },

  frame(s, _t, dt, ctx) {
    if (!s.on && !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED)) s.on = true;
    if (!s.on) return;
    s.c += dt;
    if (s.release && s.c >= s.releaseAt) settle(s);
  },

  piece(s, f) {
    const d = (s.d = partOf(f.piece, f.logo));
    if (d.role === "cup") s.g = 1 - CUP_SQUEEZE * felt(s, 0, d.side) * f.amt;
    else if (d.role === "band") s.g = BAND_FLEX * felt(s, 0, 0) * f.amt;
    else s.g = d.side * d.push * felt(s, d.lag, d.side) * f.amt;
  },

  point(s, _f, x, y, _k, out) {
    const d = s.d!;
    if (d.role === "cup") {
      out[0] = d.cx + (x - d.cx) * s.g;
      out[1] = d.cy + (y - d.cy) * s.g;
    } else if (d.role === "band") {
      out[0] = x;
      out[1] = y - (s.g * (d.bottom - y)) / (d.bottom - d.top);
    } else {
      out[0] = x + s.g;
      out[1] = y;
    }
  },

  blend(s, f, lx, ly, tx, ty, k, out) {
    const d = s.d!;
    const p = f.p;
    if (d.role !== "band") {
      out[0] = lx + (tx - lx) * p;
      out[1] = ly + (ty - ly) * p;
      return;
    }
    const ux = tx - d.cx;
    const uy = (ty - d.cy) * d.sy;
    const a = d.fa[k] + (Math.atan2(uy, ux) - d.fa[k]) * p;
    const r = d.fr[k] + (Math.hypot(ux, uy) - d.fr[k]) * p;
    out[0] = d.cx + r * Math.cos(a);
    out[1] = d.cy + (r * Math.sin(a)) / d.sy;
  },

  // Natural end: no new beats; leave once the last one has rung out.
  beforeLeave(s) {
    if (!s.on) return Promise.resolve();
    const j = beatAt(s.c);
    s.stop = j;
    s.releaseAt = DROP + j * BEAT + RUNG + RIPPLE;
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  // Interrupted (or after a natural end): nothing new lands; what is playing rings out.
  onLeave(s) {
    s.leaving = true;
    s.stop = Math.min(s.stop, beatAt(s.c));
    settle(s);
  },

  busy: () => true,
});
