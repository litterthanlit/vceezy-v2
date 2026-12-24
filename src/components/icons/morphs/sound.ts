import type { MorphPiece } from "../logo-morph-data";
import { defineMorph, type Vec } from "./types";

/**
 * Shared clock for the morphs that draw a sound rather than an object (kick,
 * sidechain, detune, hall, scratch, reverse).
 *
 * Each one is a rest pose, its sleeve-art silhouette, and a live pose that is
 * a closed-form function of a looping phrase clock. The logo always travels to
 * and from the rest pose. The clock starts as the pieces land, `mix` fades
 * from rest to live, and on the way out the clock coasts to a stop while `mix`
 * follows the piece home. So an interrupted exit never jumps.
 */

/** The clock runs once every piece is this far into the morph. */
const ARRIVED = 0.94;
/** Time constant of the clock starting and stopping (s). */
const COAST = 0.06;
/** Time constant of rest → live once the pieces have landed (s). */
const WAKE = 0.1;

interface SoundState<D, V> {
  c: number;
  rate: number;
  live: number;
  release: (() => void) | null;
  d: D | null;
  v: V;
}

interface Sound<D, V> {
  /** Loop length (s), and where in it the clock starts. */
  phrase: number;
  start: number;
  /** The rest inside the phrase [from, to] (s): a natural exit waits for it. */
  quiet: readonly [number, number];
  /** Geometry recovered from a piece's static outline, once. */
  read(piece: MorphPiece, i: number): D;
  /** Scratch values for `piece` to fill and `point` to use. */
  init(): V;
  /** Live values for one piece at phrase time `c`, faded in from rest by `mix`. */
  piece(v: V, d: D, c: number, mix: number): void;
  point(v: V, d: D, x: number, y: number, k: number, out: Vec): void;
}

export const mix = (a: number, b: number, m: number) => a + (b - a) * m;

/** Seconds since `at` on a loop of length `phrase`, counting a hit from the previous pass. */
export const since = (c: number, at: number, phrase: number) => (((c - at) % phrase) + phrase) % phrase;

/** Percussive envelope: up over `rise` (s), then an exponential fall. Peaks at 1. */
export const strike = (a: number, rise: number, fall: number) =>
  a <= 0 ? 0 : a < rise ? Math.sin((Math.PI / 2) * (a / rise)) : Math.exp((rise - a) / fall);

export function defineSound<D, V>(o: Sound<D, V>) {
  const cache = new WeakMap<MorphPiece, D>();
  const settle = (s: SoundState<D, V>) => {
    const r = s.release;
    s.release = null;
    r?.();
  };
  return defineMorph<SoundState<D, V>>({
    // The silhouettes carry the drama; a melt or swirl on the way would blur their cut edges.
    fx: false,
    spring: { stiffness: 210, damping: 21 },
    stagger: 0.05,

    init: () => ({ c: o.start, rate: 0, live: 0, release: null, d: null, v: o.init() }),
    onEnter: settle,

    frame(s, _t, dt, ctx) {
      const run = !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED);
      s.rate += ((run ? 1 : 0) - s.rate) * (1 - Math.exp(-dt / COAST));
      if (run) s.live += (1 - s.live) * (1 - Math.exp(-dt / WAKE));
      s.c = (s.c + dt * s.rate) % o.phrase;
      if (s.release && s.c >= o.quiet[0] && s.c <= o.quiet[1]) settle(s);
    },

    piece(s, f) {
      let d = cache.get(f.piece);
      if (!d) cache.set(f.piece, (d = o.read(f.piece, f.i)));
      s.d = d;
      o.piece(s.v, d, s.c, s.live * f.amt);
    },

    point: (s, _f, x, y, k, out) => o.point(s.v, s.d!, x, y, k, out),

    beforeLeave: (s) => new Promise<void>((resolve) => (s.release = resolve)),
    onLeave: settle,
    busy: () => true,
  });
}
