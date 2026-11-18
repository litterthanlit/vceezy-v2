import type { MorphPiece } from "../logo-morph-data";
import { need } from "./dots";
import { CENTER } from "./fx";
import { defineMorph } from "./types";

/**
 * Feedback: a signal fed back into itself, winding up.
 *
 * In: the crescents curl inward and chain into one spiral, innermost first.
 *
 * Hold: the spiral turns clockwise in its own plane, a tilted record. Over it
 * the feedback builds: a swell runs out along the spiral from the centre, and
 * each one comes sooner and pushes the turns a little further out than the
 * last, until a cut lets it fall quiet and it starts again. Every swell is a
 * closed-form function of the feedback clock, so it can't jitter.
 *
 * Out: the spin coasts down while the spiral uncurls back into the logo, all
 * pieces together as one disc, which settles square as it lands. A natural
 * exit waits for the cut, so it uncurls in the quiet.
 *
 * The spiral comes from scripts/icons/morphs/feedback.mjs, drawn round and
 * stretched sideways by `tilt`; everything here happens in the round plane.
 */

const [CX, CY] = CENTER;
const TAU = Math.PI * 2;
const N = 128;

// ---- spin ----------------------------------------------------------------------------

/** Hold speed (rad/s): a turn every 3.5 s, slow enough to read as a record, not a fan. */
const OMEGA = TAU / 3.5;
/** Spin-up time constant on entry (s): it gathers speed as the pieces land. */
const SPIN_UP = 0.6;
/** Coast time constant on leaving (s): about two thirds of a radian more of drift. */
const COAST = 0.35;

// ---- feedback ------------------------------------------------------------------------
// Times are seconds on the feedback clock, which starts once every piece has landed.

/** The clock starts once every piece is this far into the morph. */
const ARRIVED = 0.92;
/** How long each build runs before the cut. */
const BUILD = 2.5;
/** The cut: the swell falls to nothing in this long. */
const FALL = 0.18;
/** Quiet after the cut, before the next build: long enough for the last swell to clear the outer turn. */
const REST = 0.55;
const CYCLE = BUILD + FALL + REST;
/** Delay per half-turn (s): a swell crosses the whole spiral in about half a second. */
const DELAY = 0.06;
/** Swells per second at the start of a build and at the cut: the loop tightening. */
const F0 = 1.4;
const F1 = 3.2;
/**
 * Radial push at full swell, as a fraction of radius. Capped by the tightest
 * gap: turn 5 pushed fully into a still turn 7 closes ~6 of its ~12 units.
 */
const PUSH = 0.05;
/** Loudness at the start of a build, growing to 1 at the cut. */
const QUIET = 0.3;
/** Fade of the swells when leaving (s): they die before the spiral uncurls far. */
const HUSH = 0.15;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** How far out the feedback pushes at clock time c (≥ 0 silent before the first build). */
function swellAt(c: number) {
  if (c <= 0) return 0;
  const u = c % CYCLE;
  if (u >= BUILD + FALL) return 0;
  // linear chirp: the swell rate climbs from F0 to F1 across the build
  const phase = TAU * (F0 * u + ((F1 - F0) * u * u) / (2 * BUILD));
  const pulse = (0.5 - 0.5 * Math.cos(phase)) ** 3;
  const g = u / BUILD;
  const loud = QUIET + (1 - QUIET) * Math.min(1, g * g);
  const cut = u <= BUILD ? 1 : 1 - (u - BUILD) / FALL;
  return pulse * loud * cut * cut * (3 - 2 * cut);
}

// ---- geometry ------------------------------------------------------------------------

interface PieceData {
  tilt: number;
  /** Per rest point: its place along the whole spiral (turn + 0…1 along the half-turn), so joins share one value. */
  along: Float64Array;
}

const cache = new WeakMap<MorphPiece, PieceData>();

function pieceData(piece: MorphPiece, i: number): PieceData {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const tilt = need(m, "tilt", "feedback");
  const turn = need(m, "turn", "feedback");
  const pts = piece.pts;
  // The tips are pinched to points at the top and bottom of the half-turn, so they give its centre.
  let top = Infinity;
  let bottom = -Infinity;
  for (let k = 1; k < pts.length; k += 2) {
    top = Math.min(top, pts[k]);
    bottom = Math.max(bottom, pts[k]);
  }
  const cy = (top + bottom) / 2;
  const right = i % 2 === 1;
  const along = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    const a = Math.atan2(pts[2 * k + 1] - cy, (pts[2 * k] - CX) / tilt);
    // right halves run top → bottom, left halves bottom → top (see feedback.mjs)
    const frac = right ? (a + Math.PI / 2) / Math.PI : ((a < 0 ? a + TAU : a) - Math.PI / 2) / Math.PI;
    along[k] = turn + clamp01(frac);
  }
  d = { tilt, along };
  cache.set(piece, d);
  return d;
}

// ---- state ---------------------------------------------------------------------------

interface State {
  /** Spin angle (rad, clockwise) and speed as a share of OMEGA. */
  angle: number;
  spin: number;
  /**
   * The full turn a piece is anchored to: it is drawn turned by home + (angle − home) × amt, so it
   * sits square at amt = 0. 0 coming in; going out, the full turn nearest where the coast would carry
   * it, so what's left to make up while uncurling is under half a turn either way. Only moves while
   * every piece is fully in, where it can't jump.
   */
  home: number;
  /** Feedback clock, and whether it has started (on arrival). */
  c: number;
  started: boolean;
  /** Swell strength: 1 while holding, fading to 0 when leaving. */
  live: number;
  release: (() => void) | null;
  // per piece, set in piece()
  d: PieceData | null;
  cos: number;
  sin: number;
  push: number;
}

export const feedback = defineMorph<State>({
  // Straight travel: the crescents curl inward into the spiral. The spin is turned on top in blend.
  fx: false,
  // Critically damped and unhurried: the turn left to make up spreads over the whole uncurl.
  leaveSpring: { stiffness: 60, damping: 15.5 },
  // Every piece uncurls together, so the turning spiral stays one rigid disc.
  leaveStagger: 0,

  init: () => ({
    angle: 0,
    spin: 0,
    home: 0,
    c: 0,
    started: false,
    live: 1,
    release: null,
    d: null,
    cos: 1,
    sin: 0,
    push: 0,
  }),

  // Re-entered while uncurling: the spin and the clock run on, so the swells pick up where they were.
  onEnter(s) {
    s.release?.();
    s.release = null;
  },

  frame(s, _t, dt, ctx) {
    if (!s.started && !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED)) s.started = true;
    if (s.started) s.c += dt;
    if (dt) {
      s.spin += ((ctx.leaving ? 0 : 1) - s.spin) * (1 - Math.exp(-dt / (ctx.leaving ? COAST : SPIN_UP)));
      s.live += ((ctx.leaving ? 0 : 1) - s.live) * (1 - Math.exp(-dt / HUSH));
    }
    s.angle += OMEGA * s.spin * dt;
    if (ctx.progress.every((p) => p >= 1)) {
      s.angle %= TAU;
      s.home = ctx.leaving ? Math.round((s.angle + OMEGA * COAST) / TAU) * TAU : 0;
    }
    if (s.release && s.c % CYCLE >= BUILD + FALL) {
      s.release();
      s.release = null;
    }
  },

  piece(s, f) {
    s.d = pieceData(f.piece, f.i);
    const a = s.home + (s.angle - s.home) * f.amt;
    s.cos = Math.cos(a);
    s.sin = Math.sin(a);
    s.push = PUSH * s.live * f.amt;
  },

  point(s, _f, x, y, k, out) {
    const r = 1 + s.push * swellAt(s.c - DELAY * s.d!.along[k]);
    out[0] = CX + (x - CX) * r;
    out[1] = CY + (y - CY) * r;
  },

  // A rigid turn of the in-between shape in the disc's plane. Turning only the target would send
  // each outline point across to its twin on the far side, and the travelling shape would tear.
  blend(s, f, lx, ly, tx, ty, _k, out) {
    const tilt = s.d!.tilt;
    const ux = (lx + (tx - lx) * f.p - CX) / tilt;
    const uy = ly + (ty - ly) * f.p - CY;
    out[0] = CX + (ux * s.cos - uy * s.sin) * tilt;
    out[1] = CY + ux * s.sin + uy * s.cos;
  },

  // Natural end: let the build reach its cut, then uncurl in the quiet.
  beforeLeave(s) {
    if (!s.started) return Promise.resolve();
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  onLeave(s) {
    s.release?.();
    s.release = null;
  },

  // Spinning for as long as it is on screen.
  busy: () => true,
});
