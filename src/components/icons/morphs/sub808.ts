import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { CENTER } from "./fx";
import { defineMorph } from "./types";

/**
 * 808: the logo becomes a voice-assistant style wave (the classic Siri wave)
 * playing an 808.
 *
 * In: the crescents flatten onto the centre line, the line stretches out
 * across the width, and the wave rises out of it — each crescent becomes one
 * stroke of the stack, fading to its own depth.
 *
 * Hold: the wave flows (its phase scrolls) and murmurs between hits. On every
 * hit the amplitude spikes in ~40 ms and falls away over ~half a second, while
 * the frequency jumps up and glides back down — an 808's pitch drop — and the
 * flow surges.
 *
 * Out: the last hit rings out, the wave sinks back onto the line, and the line
 * breaks back up into the logo's crescents.
 *
 * The rest geometry comes from scripts/icons/morphs/sub808.mjs via each
 * piece's `meta`; this file mirrors its `stroke` to rebuild every stroke each
 * frame from live amplitude, frequency and phase, and owns the motion.
 */

const [CX, CY] = CENTER;

// ---- motion ----------------------------------------------------------------------------

/** Seconds between hits. */
const BEAT_S = 1.2;
/** The hit envelope's decay (s), and how fast the amplitude rises into a hit and falls back (s). */
const DECAY_S = 0.5;
const ATTACK_S = 0.04;
const FALL_S = 0.18;
/** Amplitude, as a share of the rest amplitude: murmuring between hits, and added at the top of a hit. */
const IDLE = 0.42;
const MURMUR = 0.14;
const HIT = 0.85;
/** Frequency jump at the top of a hit (× rest), gliding back down as the hit decays. */
const GLIDE = 0.3;
/** Phase speed (rad/s): flowing, and the extra surge at the top of a hit. */
const FLOW = 4.2;
const SURGE = 9;
/** The first hit lands once every stroke is this far into the morph. */
const ARRIVED = 0.95;
/** A natural exit waits for the last hit to ring down to this. */
const RUNG_OUT = 0.15;

/** Centre-line samples per stroke (sub808.mjs STEPS). */
const STEPS = 200;
const VERTS = 2 * (STEPS + 1);

// ---- helpers ------------------------------------------------------------------------

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (p: number, a: number, b: number) => {
  const u = clamp01((p - a) / (b - a));
  return u * u * (3 - 2 * u);
};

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

/** One stroke's brush outline into buf: left edge, then right edge reversed. */
function stroke(P: Wave, A: number, F: number, phase: number, ratio: number, w: number) {
  for (let j = 0; j <= STEPS; j++) {
    const x = -2 + (4 * j) / STEPS;
    const att = (P.K / (P.K + x ** 4)) ** P.K;
    cx[j] = CX + (x * P.half) / 2;
    cy[j] = CY - A * att * ratio * Math.sin(F * x - phase);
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
  op: number;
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
  d = { wave, ratio: need(m, "ratio"), w: need(m, "w"), op: need(m, "op"), seg: new Int32Array(n), t: new Float64Array(n) };
  stroke(wave, wave.A, wave.F, wave.phase, d.ratio, d.w);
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
 * wait   morphing in, no hits yet
 * run    hitting every BEAT_S
 * out    a natural exit: no new hits, waiting for the last one to ring out
 */
type Phase = "wait" | "run" | "out";

interface State {
  phase: Phase;
  /** Seconds since the last hit; the hit envelope (1 at the top of a hit, decaying). */
  since: number;
  hit: number;
  /** Live amplitude (share of rest), phase (rad) and murmur clock. */
  amp: number;
  ph: number;
  time: number;
  release: (() => void) | null;
  // per piece, set in piece()
  d: PieceData | null;
  sq: number;
  mx: number;
  my: number;
}

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

export const sub808 = defineMorph<State>({
  spring: { stiffness: 200, damping: 26 },
  leaveSpring: { stiffness: 300, damping: 30 },
  stagger: 0.05,
  // Minimum hold; beforeLeave then lets the last hit ring out.
  holdMs: 2400,

  init: () => ({ phase: "wait", since: 0, hit: 0, amp: 0, ph: 0, time: 0, release: null, d: null, sq: 0, mx: 0, my: 0 }),

  onEnter(s) {
    if (s.phase === "out") s.phase = "run";
    settle(s);
  },

  frame(s, _t, dt, ctx) {
    s.time += dt;
    if (s.phase === "wait" && !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED)) {
      s.phase = "run";
      s.since = BEAT_S; // the first hit lands on arrival
    }
    s.since += dt;
    if (s.phase === "run" && !ctx.leaving && s.since >= BEAT_S) {
      s.since = 0;
      s.hit = 1;
    } else {
      s.hit *= Math.exp(-dt / DECAY_S);
    }
    if (s.phase === "out" && s.hit < RUNG_OUT) settle(s);

    // The voice murmurs between hits; a hit lifts it fast and lets it fall slowly.
    const murmur = 0.5 + 0.5 * Math.sin(s.time * 3.1) * Math.sin(s.time * 1.9 + 1);
    const goal = s.phase === "wait" ? IDLE : IDLE + MURMUR * murmur + HIT * s.hit;
    const tau = goal > s.amp ? ATTACK_S : FALL_S;
    s.amp += (goal - s.amp) * (dt ? 1 - Math.exp(-dt / tau) : 0);
    s.ph += dt * (FLOW + SURGE * s.hit * s.hit);
  },

  piece(s, f) {
    const d = (s.d = pieceData(f.piece));
    const P = d.wave;
    // the wave only rises once its stroke has (nearly) landed on the line
    const gate = smooth(f.amt, 0.55, 1);
    stroke(P, P.A * s.amp * gate, P.F * (1 + GLIDE * s.hit), P.phase + s.ph, d.ratio, d.w);
    // Flatten onto the centre line first, stretch along it, then rise into the stroke.
    const q = f.amt;
    s.sq = smooth(q, 0, 0.45);
    s.mx = smooth(q, 0.12, 0.9);
    s.my = smooth(q, 0.4, 1);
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

  // Each stroke fades to its own depth in the stack as it arrives.
  opacity: (s, f) => 1 + (s.d!.op - 1) * smooth(f.amt, 0.3, 0.9),

  // Natural end: no new hits; leave once the last one has rung out.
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
