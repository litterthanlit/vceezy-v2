import type { MorphPiece } from "../logo-morph-data";
import { need } from "./dots";
import { defineMorph } from "./types";

// ---- groove -------------------------------------------------------------------------
// Times are seconds on the pattern clock, which starts once the speaker has
// landed. Every hit lands on an exact step time and the cone's motion is a
// sum of closed-form responses to them, so it is snappy but can't jitter.

/** Eighths at ~115 bpm. */
const STEP = 0.26;
/** Hit strengths per eighth over one bar: BOOM . . ba BOOM . . ta (as bass.ts). */
const PATTERN = [1, 0, 0, 0.55, 0.9, 0, 0, 0.3];
/** The kicks fall every this many steps (beats 1 and 3); a natural exit plays on to the next one. */
const KICKS = 4;
/** Only hits at least this strong send a pressure ring out: the two kicks. */
const BOOM = 0.9;
/** The first downbeat, this long after the speaker lands. */
const DROP = 0.15;
/** The music only starts once every piece is this far into the morph. */
const ARRIVED = 0.94;

/**
 * A hit as the cone feels it, `a` s after it lands: out over ATTACK, then a
 * spring back damped short of critical, so it dips ~15% past rest (the cone
 * deepens) and has all but settled before the next eighth.
 */
const ATTACK = 0.035;
const FREQ = 2 * Math.PI * 5;
const DAMP = 19;
/** Past this the response is under 1% of a logo unit at the cap; hits older than it are dropped. */
const RUNG = 0.34;
function punch(a: number) {
  if (a <= 0 || a >= RUNG) return 0;
  if (a < ATTACK) return Math.sin((Math.PI / 2) * (a / ATTACK));
  const t = a - ATTACK;
  return Math.exp(-DAMP * t) * (Math.cos(FREQ * t) + (DAMP / FREQ) * Math.sin(FREQ * t));
}

// ---- the cone -------------------------------------------------------------------------
// Per ring, outermost (0, the surround) to innermost (3, the dust cap). On a
// hit the cone pushes toward the viewer: each ring rises up the page and
// grows a touch about its own centre, the cap most and the surround barely,
// so the cone flattens and then, on the overshoot, deepens.

/** Rise on a full hit (logo units up the page); the rings rest 26–28 apart, so the cap climbs most of the way to ring 2's rest. */
const RISE = [2, 10, 21, 30];
/** Growth on a full hit (share of size): the inner cone swells as it comes forward. */
const GROW = [0, 0.012, 0.03, 0.06];
/** The cap leads and each ring further out follows this much later, so the push reads as one cone flexing from its centre. */
const LAG = 0.012;

// ---- the pressure ring ------------------------------------------------------------------
// Each kick sends a ring of air out from the cap: as it passes, each ring
// briefly widens a little more and settles, innermost first.

/** The front reaches ring 2 this long after the kick, then each ring further out WAVE_LAG later. */
const WAVE_HEAR = 0.05;
const WAVE_LAG = 0.07;
/** Extra widening as the front passes (share of radius), ring 0..2: it thins as it spreads. */
const WAVE = [0.012, 0.016, 0.02];
/** Front envelope: up in ~50 ms, released over ~0.25 s, normalised to peak at 1. */
const W_ATTACK = 0.018;
const W_RELEASE = 0.11;
const W_PEAK = (() => {
  const r = W_ATTACK / W_RELEASE;
  const x = r / (2 + r);
  return (1 - x) ** 2 * x ** r;
})();
const front = (a: number) => (a <= 0 ? 0 : ((1 - Math.exp(-a / W_ATTACK)) ** 2 * Math.exp(-a / W_RELEASE)) / W_PEAK);
/** Fronts older than this have faded below 0.1%. */
const W_RUNG = 0.9;

// ---- pieces ---------------------------------------------------------------------------

/** Ring index (0 = surround … 3 = cap) and the centre it sits on, which it scales about. */
interface Ring {
  ring: number;
  ox: number;
  oy: number;
}

const cache = new WeakMap<MorphPiece, Ring>();

function ringOf(piece: MorphPiece): Ring {
  let d = cache.get(piece);
  if (d) return d;
  d = { ring: need(piece.meta, "ring", "speaker"), ox: piece.origin[0], oy: piece.origin[1] };
  cache.set(piece, d);
  return d;
}

// ---- state ----------------------------------------------------------------------------

interface State {
  /** Pattern clock (s), and whether it has started. */
  c: number;
  on: boolean;
  leaving: boolean;
  /** Last step allowed to fire, and step ranges silenced while heading home before a re-entry. */
  stop: number;
  mute: [number, number][];
  release: (() => void) | null;
  releaseAt: number;
  // per piece, set in piece()
  d: Ring | null;
  /** Scale about the ring's centre, and how far it rises (logo units). */
  k: number;
  rise: number;
}

const stepAt = (c: number) => Math.floor((c - DROP) / STEP);
const hitAt = (j: number) => DROP + j * STEP;

function fires(s: State, j: number) {
  if (j < 0 || j > s.stop) return false;
  for (const [a, b] of s.mute) if (j >= a && j <= b) return false;
  return true;
}

/** Sum of every hit's cone response, felt `lag` s late. */
function cone(s: State, lag: number) {
  const c = s.c - lag;
  let v = 0;
  for (let j = Math.max(0, stepAt(c - RUNG)); j <= stepAt(c); j++) {
    const amp = PATTERN[j % PATTERN.length];
    if (amp && fires(s, j)) v += amp * punch(c - hitAt(j));
  }
  return v;
}

/** Sum of every kick's pressure front, felt `lag` s late. */
function wave(s: State, lag: number) {
  const c = s.c - lag;
  let v = 0;
  for (let j = Math.max(0, stepAt(c - W_RUNG)); j <= stepAt(c); j++) {
    const amp = PATTERN[j % PATTERN.length];
    if (amp >= BOOM && fires(s, j)) v += amp * front(c - hitAt(j));
  }
  return v;
}

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

/**
 * Speaker: a woofer cone on the logo's tilted plane, playing a ~115 bpm kick
 * pattern (BOOM . . ba BOOM . . ta). On each hit the cone pushes toward the
 * viewer: the dust cap and inner rings rise up the page and swell a touch,
 * the outer rings less and the surround barely, then everything springs back
 * past rest with a small overshoot, so the cone flattens and deepens. Each
 * kick also sends a faint pressure ring out from the cap through the rings.
 *
 * Out, a natural exit plays on to the next kick and lets it ring out before
 * the cone opens back into the logo; interrupted, nothing new fires and what
 * is playing rings out as it opens.
 */
export const speaker = defineMorph<State>({
  // Straight travel: the crescents close into rings and the inner pair folds into the cap; any melt or swirl reads as blobs next to the still.
  fx: false,
  // Minimum hold; beforeLeave then plays on to the next kick and lets it ring out.
  holdMs: 2400,

  init: () => ({ c: 0, on: false, leaving: false, stop: Infinity, mute: [], release: null, releaseAt: Infinity, d: null, k: 1, rise: 0 }),

  onEnter(s) {
    // Re-entered while heading home (state kept): what still rings plays on, and the groove picks up from the next step.
    if (!s.leaving) return;
    s.leaving = false;
    const resume = stepAt(s.c) + 1;
    if (s.stop !== Infinity && resume > s.stop + 1) s.mute.push([s.stop + 1, resume - 1]);
    s.stop = Infinity;
    settle(s);
  },

  frame(s, _t, dt, ctx) {
    if (!s.on && !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED)) s.on = true;
    if (!s.on) return;
    s.c += dt;
    if (s.mute.length && s.mute[0][1] < stepAt(s.c - W_RUNG)) s.mute.shift();
    if (s.release && s.c >= s.releaseAt) settle(s);
  },

  piece(s, f) {
    const d = (s.d = ringOf(f.piece));
    const r = d.ring;
    const e = cone(s, (3 - r) * LAG) * f.amt;
    const w = r < 3 ? WAVE[r] * wave(s, WAVE_HEAR + (2 - r) * WAVE_LAG) * f.amt : 0;
    s.k = 1 + GROW[r] * e + w;
    s.rise = RISE[r] * e;
  },

  point(s, _f, x, y, _k, out) {
    const d = s.d!;
    out[0] = d.ox + (x - d.ox) * s.k;
    out[1] = d.oy + (y - d.oy) * s.k - s.rise;
  },

  // Natural end: play on to the next kick, then leave once it has rung out.
  beforeLeave(s) {
    if (!s.on) return Promise.resolve();
    const end = Math.max(0, Math.ceil((stepAt(s.c) + 1) / KICKS) * KICKS);
    s.stop = end;
    s.releaseAt = hitAt(end) + RUNG;
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  // Interrupted (or after a natural end): nothing new fires; what is playing rings out.
  onLeave(s) {
    s.leaving = true;
    s.stop = Math.min(s.stop, stepAt(s.c));
    settle(s);
  },

  busy: () => true,
});
