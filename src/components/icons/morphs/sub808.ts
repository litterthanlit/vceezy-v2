import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { CENTER } from "./fx";
import { defineMorph } from "./types";

/**
 * 808: the logo becomes a voice-assistant style wave (the Siri wave) playing
 * an 808.
 *
 * In: the crescents flatten onto the centre line, the line stretches out
 * across the width, and the wave rises out of it. Each ring becomes one solid
 * stroke (its left and right crescents merge into it): the outer ring the
 * heavy main stroke, the inner rings lighter companions that swing less.
 *
 * Hold: the strokes flow along together, but each at its own pace, with its
 * phase, frequency and amplitude wandering on slow sines of its own, so they
 * drift apart and back and weave through each other like liquid. Every BEAT_S
 * an 808 lands as a soft boom: the amplitude swells over SWELL_S and ebbs
 * away, rippling out from the innermost stroke to the main one, while the
 * frequency leans up a little and the flow quickens. Everything is
 * continuous, velocity included — no snaps, no jumps.
 *
 * Out: the last boom ebbs, the wave sinks back onto the line, and the line
 * breaks back up into the logo's crescents, all rings together.
 *
 * The rest geometry comes from scripts/icons/morphs/sub808.mjs via each
 * piece's `meta`; this file mirrors its `stroke` to rebuild every stroke each
 * frame from live amplitude, frequency and phase, and owns the motion.
 */

const [CX, CY] = CENTER;

// ---- motion ----------------------------------------------------------------------------

/** Seconds between booms. */
const BEAT_S = 1.2;
/** A boom swells to its top this long after it lands (s), then ebbs over about twice that. */
const SWELL_S = 0.3;
/** Amplitude, as a share of the rest amplitude: calm floor, slow breathing on top, and a boom's top. */
const CALM = 0.36;
const BREATH = 0.14;
const BOOM = 0.5;
/** Frequency lean at the top of a boom (× rest), and its slow wander. */
const PITCH = 0.06;
const DRIFT = 0.04;
/** Flow speed (rad/s), and how much faster it runs at the top of a boom (× normal). */
const FLOW = 2.8;
const SURGE = 0.5;
/** How far (rad) each stroke's phase wanders around the shared flow. */
const WANDER = 0.55;
/** The first boom lands once every stroke is this far into the morph. */
const ARRIVED = 0.92;
/** A natural exit waits for the last boom to ebb to this. */
const RUNG_OUT = 0.12;

/**
 * Each ring's stroke has its own motion, outermost (the main stroke) first:
 * its flow pace (× FLOW), the rates (rad/s) of its breathing and wandering,
 * and how late (s) a boom reaches it — innermost first, rippling outward.
 */
const MOTION = [
  { pace: 1, breathe: [0.9, 1.7], wander: 0.7, lag: 0.15 },
  { pace: 1.07, breathe: [1.3, 0.7], wander: 1.0, lag: 0.1 },
  { pace: 0.94, breathe: [1.1, 1.9], wander: 0.8, lag: 0.05 },
  { pace: 1.1, breathe: [0.8, 1.5], wander: 1.2, lag: 0 },
];
const LAST_LAG = Math.max(...MOTION.map((v) => v.lag));
/** Age (s) of a boom that never happened: rings at exactly 0. */
const LONG_AGO = 1e3;

/** Centre-line samples per stroke (sub808.mjs STEPS). */
const STEPS = 200;
const VERTS = 2 * (STEPS + 1);

// ---- helpers ------------------------------------------------------------------------

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (p: number, a: number, b: number) => {
  const u = clamp01((p - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/** One boom's envelope τ s after it lands: 0 before, swelling to 1 at SWELL_S, then ebbing; flat at τ = 0, so it never kicks. */
function boom(tau: number) {
  if (tau <= 0) return 0;
  const u = tau / SWELL_S;
  return u * u * Math.exp(2 - 2 * u);
}

function need(m: MorphMeta | undefined, key: string): number {
  const v = m?.[key];
  if (typeof v !== "number") throw new Error(`808: piece meta is missing "${key}" — run npm run icons`);
  return v;
}

// ---- geometry (mirrors scripts/icons/morphs/sub808.mjs) -----------------------------------------

interface Wave {
  half: number;
  A: number;
  F: number;
  phase: number;
  K: number;
  power: number;
}

const cx = new Float64Array(STEPS + 1);
const cy = new Float64Array(STEPS + 1);
const cum = new Float64Array(STEPS + 1);
const buf = new Float64Array(VERTS * 2);

/** One stroke's brush outline into buf (left edge, then right edge reversed) for amplitude amp, frequency F and phase ph. */
function stroke(P: Wave, amp: number, F: number, ph: number, w: number) {
  for (let j = 0; j <= STEPS; j++) {
    const x = -2 + (4 * j) / STEPS;
    const att = (P.K / (P.K + x ** 4)) ** P.K;
    cx[j] = CX + (x * P.half) / 2;
    cy[j] = CY - amp * att * Math.sin(F * x - ph);
  }
  cum[0] = 0;
  for (let j = 1; j <= STEPS; j++) cum[j] = cum[j - 1] + Math.hypot(cx[j] - cx[j - 1], cy[j] - cy[j - 1]);
  const total = cum[STEPS] || 1;
  for (let j = 0; j <= STEPS; j++) {
    const a = Math.max(j - 1, 0);
    const b = Math.min(j + 1, STEPS);
    const len = Math.hypot(cx[b] - cx[a], cy[b] - cy[a]) || 1;
    const nx = -(cy[b] - cy[a]) / len;
    const ny = (cx[b] - cx[a]) / len;
    const hw = (w * Math.sin(Math.PI * (cum[j] / total)) ** P.power) / 2;
    const r = VERTS - 1 - j;
    buf[2 * j] = cx[j] + nx * hw;
    buf[2 * j + 1] = cy[j] + ny * hw;
    buf[2 * r] = cx[j] - nx * hw;
    buf[2 * r + 1] = cy[j] - ny * hw;
  }
}

// ---- per-piece static data ---------------------------------------------------------------

interface PieceData {
  wave: Wave;
  ratio: number;
  w: number;
  f: number;
  off: number;
  /** Rest point k sits on outline segment seg[k] → seg[k] + 1, this far along it. */
  seg: Int32Array;
  t: Float64Array;
}

const cache = new WeakMap<MorphPiece, PieceData>();

function pieceData(piece: MorphPiece): PieceData {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const wave: Wave = { half: need(m, "half"), A: need(m, "A"), F: need(m, "F"), phase: need(m, "phase"), K: need(m, "K"), power: need(m, "power") };
  const pts = piece.pts;
  const n = pts.length >> 1;
  d = { wave, ratio: need(m, "ratio"), w: need(m, "w"), f: need(m, "f"), off: need(m, "off"), seg: new Int32Array(n), t: new Float64Array(n) };
  stroke(wave, wave.A * d.ratio, wave.F * d.f, wave.phase + d.off, d.w);
  let worst = 0;
  for (let k = 0; k < n; k++) {
    const px = pts[2 * k];
    const py = pts[2 * k + 1];
    let best = Infinity;
    for (let j = 0; j < VERTS; j++) {
      const j2 = (j + 1) % VERTS;
      const ax = buf[2 * j];
      const ay = buf[2 * j + 1];
      const ex = buf[2 * j2] - ax;
      const ey = buf[2 * j2 + 1] - ay;
      const ll = ex * ex + ey * ey;
      const t = ll > 1e-12 ? clamp01(((px - ax) * ex + (py - ay) * ey) / ll) : 0;
      const dist = Math.hypot(ax + ex * t - px, ay + ey * t - py);
      if (dist < best) {
        best = dist;
        d.seg[k] = j;
        d.t[k] = t;
      }
    }
    worst = Math.max(worst, best);
  }
  // Development guard: the rebuilt rest stroke must pass through the generated outline.
  if (process.env.NODE_ENV !== "production" && worst > 0.2) {
    console.error(`808: the rebuilt wave is ${worst.toFixed(2)} units off the generated outline at rest — sub808.ts no longer mirrors scripts/icons/morphs/sub808.mjs`);
  }
  cache.set(piece, d);
  return d;
}

// ---- state ------------------------------------------------------------------------------------

/**
 * wait   morphing in (or back in); the beat starts on arrival
 * run    a boom every BEAT_S
 * out    a natural exit: no new booms, waiting for the last one to ebb
 */
type Phase = "wait" | "run" | "out";

interface State {
  phase: Phase;
  /** Seconds since the latest boom and the one before it (older ones have died away). */
  since: number;
  before: number;
  /** Seconds on screen, and the flow clock (seconds, quickened by booms). */
  time: number;
  flow: number;
  release: (() => void) | null;
  // per piece, set in piece()
  d: PieceData | null;
  sq: number;
  mx: number;
  my: number;
}

/** The boom envelope as heard `lag` s late: the booms still ringing, summed. */
const envelope = (s: State, lag: number) => boom(s.since - lag) + boom(s.before - lag);

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

export const sub808 = defineMorph<State>({
  // Critically damped: the line stretches and the wave rises without a snap.
  spring: { stiffness: 100, damping: 20 },
  leaveSpring: { stiffness: 80, damping: 18 },
  stagger: 0.08,
  // All rings sink and break back up together, so no crescent lands inside a half-collapsed lens.
  leaveStagger: 0,
  // Minimum hold; beforeLeave then lets the last boom ebb.
  holdMs: 2400,

  init: () => ({ phase: "wait", since: LONG_AGO, before: LONG_AGO, time: 0, flow: 0, release: null, d: null, sq: 0, mx: 0, my: 0 }),

  onEnter(s) {
    if (s.phase === "out") s.phase = "run";
    settle(s);
  },

  frame(s, _t, dt, ctx) {
    s.time += dt;
    s.since += dt;
    s.before += dt;
    // On arrival the beat starts (or, re-entered, picks up where it left off).
    if (s.phase === "wait" && !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED)) s.phase = "run";
    if (s.phase === "run" && !ctx.leaving && s.since >= BEAT_S) {
      s.before = s.since;
      s.since = 0;
    }
    if (s.phase === "out" && s.since > SWELL_S + LAST_LAG && envelope(s, LAST_LAG) < RUNG_OUT) settle(s);
    s.flow += dt * (1 + SURGE * envelope(s, 0));
  },

  piece(s, f) {
    const d = (s.d = pieceData(f.piece));
    const P = d.wave;
    // both crescents of a ring become the same stroke
    const r = f.i >> 1;
    const v = MOTION[r];
    const t = s.time;
    const e = envelope(s, v.lag);
    const breath = 0.5 + 0.25 * (Math.sin(t * v.breathe[0] + r * 1.7) + Math.sin(t * v.breathe[1] + r * 2.9));
    // the wave only rises once its stroke has (nearly) landed on the line
    const rise = smooth(f.amt, 0.45, 0.95);
    const a = P.A * d.ratio * rise * (CALM + BREATH * breath + BOOM * e);
    const F = P.F * d.f * (1 + PITCH * e + DRIFT * Math.sin(t * v.breathe[1] * 0.8 + r));
    const ph = P.phase + d.off + FLOW * v.pace * s.flow + WANDER * Math.sin(t * v.wander + r * 2.3);
    stroke(P, a, F, ph, d.w);
    // Flatten onto the centre line first, stretch along it, then rise into the stroke.
    const q = f.amt;
    s.sq = smooth(q, 0, 0.4);
    s.mx = smooth(q, 0.15, 0.85);
    s.my = smooth(q, 0.45, 1);
  },

  point(s, _f, _x, _y, k, out) {
    const d = s.d!;
    const j = d.seg[k];
    const j2 = (j + 1) % VERTS;
    const t = d.t[k];
    out[0] = buf[2 * j] + (buf[2 * j2] - buf[2 * j]) * t;
    out[1] = buf[2 * j + 1] + (buf[2 * j2 + 1] - buf[2 * j + 1]) * t;
  },

  blend(s, _f, lx, ly, tx, ty, _k, out) {
    const fy = CY + (ly - CY) * (1 - 0.95 * s.sq);
    out[0] = lx + (tx - lx) * s.mx;
    out[1] = fy + (ty - fy) * s.my;
  },

  // Natural end: no new booms; leave once the last one has ebbed.
  beforeLeave(s) {
    if (s.phase !== "run") return Promise.resolve();
    s.phase = "out";
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  onLeave(s) {
    s.phase = "wait";
    settle(s);
  },

  // The wave keeps flowing for as long as it is on screen.
  busy: () => true,
});
