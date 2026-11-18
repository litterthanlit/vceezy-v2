import type { MorphPiece } from "../logo-morph-data";
import { need } from "./dots";
import { CENTER, clamp01 } from "./fx";
import { defineMorph } from "./types";

const [CX, CY] = CENTER;

// ---- the strike ----------------------------------------------------------------------
// Times are seconds on the morph clock `t`. Everything a strike moves is a
// closed-form response of the time since it landed, so nothing can jitter.

/** Strikes only start once every piece is this far into the morph. */
const ARRIVED = 0.9;
/** The first strike, this long after arrival: long enough to see the fork still. */
const FIRST = 0.25;
/** Then one every PERIOD: the last has fully rung out, with a beat of silence. */
const PERIOD = 2.4;
/** A natural exit waits until the latest strike is this old, so the fork has rung down before it opens. */
const EXIT_AFTER = 1.1;

/** The tines' visible stand-in for 440 Hz: ~6 frames a cycle at 60 fps, so it reads as a shiver and never aliases. */
const HZ = 9.5;
/** Decay time constant (s): down to ~1% by 1.5 s. */
const DECAY = 0.33;
/** Tine tip excursion at the strike (logo units, either way): a third of the gap between the tines. */
const SHIVER = 9;
/** Silent once the envelope is below ~1% of a logo unit. */
const RUNG = 2;

/** Tine sway `a` s after the strike: out first (both tines spread), then a decaying sine. */
const sway = (a: number) => (a <= 0 || a >= RUNG ? 0 : Math.sin(2 * Math.PI * HZ * a) * Math.exp(-a / DECAY));

// ---- the rings -----------------------------------------------------------------------
// Each strike sends a pulse out through the rings: ring 2 (innermost) first,
// each further ring LAG later, each pushed out from the centre by PULSE[ring]
// of its radius and settling back.

/** Innermost ring hears the strike this long after it lands; each ring further out LAG later. */
const HEAR = 0.04;
const LAG = 0.08;
/** Radial push per ring at the pulse's peak, outermost (0) to innermost (2): the sound thins as it spreads. */
const PULSE = [0.022, 0.028, 0.035];
/** Pulse envelope: up in ~70 ms, released over ~0.4 s, normalised to peak at 1. */
const ATTACK = 0.025;
const RELEASE = 0.18;
const ENV_PEAK = (() => {
  const r = ATTACK / RELEASE;
  const x = r / (2 + r);
  return (1 - x) ** 2 * x ** r;
})();
const env = (a: number) => (a <= 0 ? 0 : ((1 - Math.exp(-a / ATTACK)) ** 2 * Math.exp(-a / RELEASE)) / ENV_PEAK);
/** Rings rest a touch quieter than the fork, so the pulse can lift them to full. */
const RING_REST = 0.85;

// ---- pieces --------------------------------------------------------------------------

type Data =
  /** Side (−1 left, +1 right); the tine's top and bow y, so sway can taper to 0 at the bow. */
  | { role: "tine"; side: number; top: number; bow: number }
  | { role: "ring"; ring: number };

const cache = new WeakMap<MorphPiece, Data>();

function dataOf(piece: MorphPiece): Data {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  if (m?.role === "tine") d = { role: "tine", side: need(m, "side", "fork"), top: need(m, "top", "fork"), bow: need(m, "bow", "fork") };
  else d = { role: "ring", ring: need(m, "ring", "fork") };
  cache.set(piece, d);
  return d;
}

// ---- state ---------------------------------------------------------------------------

interface State {
  /** Morph clock this frame. */
  t: number;
  /** When the latest strike landed, and when the next is due (Infinity until arrival). */
  struck: number;
  next: number;
  /** No new strikes: leaving, or a natural exit is waiting for the ring to die down. */
  quiet: boolean;
  release: (() => void) | null;
  // per piece, set in piece()
  d: Data | null;
  /** Tine: sideways tip excursion this frame. Ring: radial scale about the centre. */
  dx: number;
  k: number;
  alpha: number;
}

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

/**
 * Tuning fork. The logo's innermost pair closes into a fork; the three
 * crescents either side stay put as the sound it gives off.
 *
 * Shortly after landing it is struck, and again every 2.4 s. Each strike sets
 * the tines shivering: they spread and close together, most at the tips and
 * not at all from the bow down, at a visible 9.5 Hz decaying over ~1.5 s.
 * The rings answer with a pulse that runs outward, innermost first: each
 * pushes out a few percent from the centre, lifts to full strength and
 * settles.
 */
export const fork = defineMorph<State>({
  spring: { stiffness: 170, damping: 20 },
  stagger: 0,
  // Minimum hold; beforeLeave then lets the latest strike ring down.
  holdMs: 2800,

  init: () => ({ t: 0, struck: -Infinity, next: Infinity, quiet: false, release: null, d: null, dx: 0, k: 1, alpha: 1 }),

  onEnter(s) {
    s.quiet = false;
    settle(s);
    // Re-entered while heading home: strike again soon rather than catch up on strikes missed while away.
    if (s.next !== Infinity && s.next < s.t + FIRST) s.next = s.t + FIRST;
  },

  frame(s, t, _dt, ctx) {
    s.t = t;
    if (s.next === Infinity && !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED)) s.next = t + FIRST;
    if (!s.quiet && t >= s.next) {
      s.struck = s.next;
      s.next += PERIOD;
      if (s.next <= t) s.next = t + PERIOD;
    }
    if (s.release && t >= s.struck + EXIT_AFTER) settle(s);
  },

  piece(s, f) {
    const d = (s.d = dataOf(f.piece));
    const a = s.t - s.struck;
    if (d.role === "tine") {
      s.dx = d.side * SHIVER * sway(a) * f.amt;
      return;
    }
    const e = env(a - HEAR - (2 - d.ring) * LAG);
    s.k = 1 + PULSE[d.ring] * e * f.amt;
    s.alpha = 1 - f.amt * (1 - RING_REST) * (1 - Math.min(1, e));
  },

  point(s, _f, x, y, _k, out) {
    const d = s.d!;
    if (d.role === "ring") {
      out[0] = CX + (x - CX) * s.k;
      out[1] = CY + (y - CY) * s.k;
      return;
    }
    // A cantilever's first mode: no slope at the bow, so the tine bends out of the bow smoothly.
    const h = clamp01((d.bow - y) / (d.bow - d.top));
    out[0] = x + s.dx * h * h;
    out[1] = y;
  },

  blend(_s, f, lx, ly, tx, ty, _k, out) {
    // Straight travel: the tines stand up and their feet meet in the stem; the rings are the logo's own crescents, so only the live pulse comes in with p.
    out[0] = lx + (tx - lx) * f.p;
    out[1] = ly + (ty - ly) * f.p;
  },

  opacity(s) {
    return s.d?.role === "ring" ? s.alpha : 1;
  },

  // Natural end: no more strikes; leave once the latest has rung down.
  beforeLeave(s) {
    s.quiet = true;
    if (s.t >= s.struck + EXIT_AFTER) return Promise.resolve();
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  onLeave(s) {
    s.quiet = true;
    settle(s);
  },

  busy: () => true,
});
