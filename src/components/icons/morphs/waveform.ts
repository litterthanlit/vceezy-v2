import type { MorphPiece } from "../logo-morph-data";
import { bead, dotPose, dotRow, meltOf, need, needList, placeDot, type DotPose, type DotRow } from "./dots";
import { CENTER } from "./fx";
import { defineMorph } from "./types";

const [CX] = CENTER;

// ---- groove -----------------------------------------------------------------
// A small drum pattern feeds the bars, and each bar reads it like a spectrum
// analyser does: a fast attack and a slow exponential release, no bounce
// (see https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/smoothingTimeConstant).
// The level is a smooth function of the bar's position, so neighbouring bars
// move together the way adjacent frequency bands do, under a bell across the
// cluster: the middle stands tall, the sides stay lower. Over it all runs a
// voice: words of tall bars drifting across, with runs of dots between them.
// Times are seconds on the pattern clock (0 = the morph started).

const BEAT = 0.5; // 120 bpm
const STEP = BEAT / 2; // eighths
const DROP = 0.32; // first downbeat: lands as the outer ring reaches the line
const PHRASE = 12; // steps per phrase (6 beats); the last beat is a fill
const LOOKBACK = 8; // steps of history that still ring out
const RIPPLE = 0.09; // s for a kick to travel from the centre bars out to the edges
const BARS = 32; // four per piece; slot 0 … 31 left → right (see scripts/icons/morphs/waveform.mjs)
const MID = (BARS - 1) / 2;
/** Loudness across the cluster (u = −1 … 1): the centre bars stand tall, the sides stay lower. */
const bell = (u: number) => 0.4 + 0.6 * Math.exp(-2.4 * u * u);
/** Overall drive: the music sits high in the meter, so hits press into the soft clip. */
const GAIN = 1.4;
/** Levels soft-clip from here up toward full scale (1), which fits the viewBox. */
const KNEE = 0.8;
/** How much a hit can vary from band to band (fraction). */
const GRAIN = 0.22;

/** Meter ballistics: rise and fall time constants (s). */
const ATTACK = 0.045;
const RELEASE = 0.28;

/** Voice: bars per second the words drift (right → left), and their mean length in bars. */
const DRIFT = 4;
const WORD = 3;

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 0x9e37, 0x85ebca6b) ^ Math.imul(b + 0x7f4a, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

const smooth = (p: number, a: number, b: number) => {
  const u = p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a);
  return u * u * (3 - 2 * u);
};

/** Smooth 1-D value noise (0..1): continuous in z, so a bar sampling it as it drifts never jumps. */
const noise = (z: number, seed: number) => {
  const i = Math.floor(z);
  const f = z - i;
  return hash(i, seed) + (hash(i + 1, seed) - hash(i, seed)) * f * f * (3 - 2 * f);
};

/** The voice at a bar (0..1): words of uneven syllables separated by silence, drifting across. */
function voice(slot: number, c: number) {
  const z = slot + c * DRIFT;
  const word = smooth(noise(z / WORD, 1), 0.36, 0.52);
  const syllable = smooth(0.6 * noise(z * 0.9, 2) + 0.4 * noise(z * 2.1, 3), 0.2, 0.8);
  return word * (0.12 + 0.88 * syllable);
}

// ---- bars --------------------------------------------------------------------
// Each piece holds four capsule bars, drawn at rest as a row of round dots
// (see ./dots). A bar grows by stretching its dot upright: the caps keep their
// exact round shape and the sides become the straight edges between them.

interface Bars {
  row: DotRow;
  /** The bars' slots in the cluster, 0 … 31 left → right. */
  slot: readonly number[];
  /** How far a cap travels from rest to full scale. */
  reach: number;
}

const cache = new WeakMap<MorphPiece, Bars>();

function barsOf(piece: MorphPiece): Bars {
  let d = cache.get(piece);
  if (d) return d;
  const row = dotRow(piece, "waveform");
  d = { row, slot: needList(piece.meta, "slots", "waveform"), reach: need(piece.meta, "h", "waveform") / 2 - row.r };
  cache.set(piece, d);
  return d;
}

interface State {
  /** Pattern clock: engine time minus `t0`. Restarted when the morph is re-entered mid-leave. */
  c: number;
  t0: number;
  leaving: boolean;
  /** 0 = transit paths for arriving, 1 = for leaving; eased so an interrupted transit never jumps. */
  dir: number;
  /** Meter level (0 = a dot, 1 = full scale) per bar, by slot. */
  h: Float64Array;
  /** Kick envelope per bar. */
  kick: Float64Array;
  /** Last step allowed to fire, and when the sustained bed falls silent. */
  stop: number;
  quietAt: number;
  release: (() => void) | null;
  releaseAt: number;
  /** How strong the goo melt is this frame (0..1), set in frame(). */
  melt: number;
  // per-piece scratch, set in piece(): its bars and their live pose
  bars: Bars | null;
  pose: DotPose;
  /** How far the seams may open toward the logo (0 while the bars stand). */
  open: number;
  sq: number;
  mx: number;
  my: number;
}

/** The music's level for the bar in `slot` at pattern time c, before soft clipping and the voice. */
function level(s: State, slot: number, c: number) {
  s.kick[slot] = 0;
  if (c < DROP) return 0; // silence: a row of dots
  // −1 … 1 across the bars: the centre is the low end, where the kick lives
  const u = (slot - MID) / MID;
  const centre = 1 - 0.55 * u * u;
  const edge = 0.35 + 0.65 * u * u;
  const ring = Math.abs(u) * RIPPLE;
  const n = Math.min(Math.floor((c - DROP) / STEP), s.stop);
  let kick = 0;
  let duck = 0;
  let perc = 0;
  for (let j = Math.max(0, n - LOOKBACK); j <= n; j++) {
    const age = c - (DROP + j * STEP);
    const b = j % PHRASE;
    const a = age - ring;
    if (a < 0) continue;
    // every hit lands a little differently in each band, so the bars never line up into a clean outline
    const g = 1 - GRAIN * hash(j, slot + 1);
    if (b === 0) {
      // the one: a soft crash lifts every bar, rippling out from the centre
      perc += 0.9 * g * (0.85 + 0.15 * centre) * Math.exp(-a / (j === s.stop ? 0.18 : 0.3));
      duck += Math.exp(-a / 0.3);
      continue;
    }
    if (b % 2 === 0) {
      kick += 0.95 * g * centre * (0.9 + 0.1 * hash(j, 0)) * Math.exp(-a / 0.14);
      duck += Math.exp(-a / 0.25);
    } else if (b >= PHRASE - 2) {
      // fill: a sweep rising left → right into the next downbeat
      perc += 0.55 * g * (0.4 + 0.6 * (slot / (BARS - 1))) * Math.exp(-age / 0.12);
    } else if (b % 4 === 3) {
      // offbeat snare: the outer bars answer the kick
      perc += 0.55 * g * edge * Math.exp(-age / 0.14);
    }
  }
  // the music between hits: a smooth spectrum drifting across the bars, ducking under every kick
  const flow = 0.5 + 0.5 * Math.sin(c * 2.6 + u * 2.6) * Math.sin(c * 1.7 - u * 1.75);
  const body = (0.3 + 0.5 * flow) * (0.6 + 0.4 * centre) * (1 - 0.6 * Math.min(duck, 1));
  const bed = c < s.quietAt ? 1 : Math.exp(-(c - s.quietAt) / 0.12);
  s.kick[slot] = kick;
  return GAIN * bell(u) * (bed * body + kick + perc);
}

/** Cut the music where it is: nothing new fires, everything rings out to the row of dots. */
function cut(s: State) {
  s.stop = Math.min(s.stop, Math.floor((s.c - DROP) / STEP));
  s.quietAt = Math.min(s.quietAt, s.c);
}

/**
 * Waveform. The logo flattens onto its centre line like an oscilloscope at
 * rest, the line breaks into a row of dots (four per crescent), and on the
 * downbeat they rise into tall round-ended bars, highest in the middle,
 * reading a 120 bpm groove like a spectrum analyser: kicks lift the centre and
 * ripple outward while the music between them drifts across the bars as words
 * and gaps and ducks under each kick, offbeat snares answer from the edges,
 * and a fill sweeps across into a closing crash. Every bar rises fast and
 * falls slowly, with no bounce. The bars ring out to dots and the logo opens
 * back out of the line.
 */
export const waveform = defineMorph<State>({
  spring: { stiffness: 380, damping: 34 },
  // the flattening logo melts into beads on a liquid trace, then snaps apart crisp
  fx: { goo: 0.7 },
  stagger: 0.06,
  // Minimum hold; beforeLeave then plays on to the end of the phrase, so the exit lands on the beat.
  holdMs: 1600,
  init: () => ({
    c: 0,
    t0: 0,
    leaving: false,
    dir: 0,
    h: new Float64Array(BARS),
    kick: new Float64Array(BARS),
    stop: Infinity,
    quietAt: Infinity,
    release: null,
    releaseAt: 0,
    bars: null,
    melt: 0,
    pose: dotPose(4),
    open: 1,
    sq: 0,
    mx: 0,
    my: 0,
  }),
  frame(s, t, dt, ctx) {
    const c = (s.c = t - s.t0);
    s.melt = meltOf(ctx.progress);
    s.dir += ((s.leaving ? 1 : 0) - s.dir) * (1 - Math.exp(-dt / 0.06));
    for (let i = 0; i < BARS; i++) {
      const e = level(s, i, c);
      // the voice shapes the soft-clipped level, so loud passages still read as words and gaps
      const target = (e < KNEE ? e : KNEE + (1 - KNEE) * Math.tanh((e - KNEE) / (1 - KNEE))) * voice(i, c);
      const tau = target > s.h[i] ? ATTACK : RELEASE;
      s.h[i] += (target - s.h[i]) * (dt ? 1 - Math.exp(-dt / tau) : 0);
    }
    if (s.release && c >= s.releaseAt) {
      s.release();
      s.release = null;
    }
  },
  piece(s, f) {
    if (f.leaving !== s.leaving) {
      s.leaving = f.leaving;
      // Re-entered while folding back (state is kept): replay the arrival — silence, then the drop.
      if (!f.leaving) {
        s.t0 += s.c - 0.05;
        s.c = 0.05;
        s.stop = Infinity;
        s.quietAt = Infinity;
      }
    }
    // a bar only rises once its piece has (nearly) landed, so transit is always logo ↔ line
    const gate = smooth(f.amt, 0.6, 1);
    s.open = (1 - gate) ** 2;
    const bars = (s.bars = barsOf(f.piece));
    const pose = s.pose;
    for (let j = 0; j < bars.slot.length; j++) {
      const slot = bars.slot[j];
      const x = bars.row.x[j];
      pose.h[j] = bars.reach * s.h[slot] * gate;
      pose.s[j] = bead(s.melt, pose.h[j]);
      // kicks shove the bars outward from the centre a touch
      pose.x[j] = x + (x - CX) * 0.035 * Math.min(s.kick[slot], 1) * gate;
    }
    // Arriving, the logo flattens onto the centre line first, then the line breaks into dots.
    // Leaving, the bars drop to dots on the line, then each crescent grows out of it as it
    // travels — the inner rings open first, so this keeps them clear of the outer ones.
    const q = f.amt;
    const d = s.dir;
    s.sq = smooth(q, 0, 0.5) * (1 - d) + smooth(q, 0.1, 0.75) * d;
    s.mx = smooth(q, 0.15, 0.85) * (1 - d) + smooth(q, 0.05, 0.8) * d;
    s.my = smooth(q, 0.5, 1) * (1 - d) + smooth(q, 0.55, 1) * d;
  },
  point(s, _f, _x, y, k, out) {
    if (s.bars) placeDot(s.bars.row, s.pose, k, y, out);
  },
  blend(s, f, lx, ly, tx, ty, k, out) {
    const cy = f.piece.origin[1];
    const fy = cy + (ly - cy) * (1 - 0.94 * s.sq);
    out[0] = lx + (tx - lx) * s.mx;
    out[1] = fy + (ty - fy) * s.my;
    // the seams stay shut while their bars stand, and open into the crescent once they are dots
    if (!s.bars?.row.dir[k]) out[1] = cy + (out[1] - cy) * s.open;
  },
  // Natural end: play to the end of the phrase, land a crash, let it ring out, then fold.
  beforeLeave(s) {
    const now = Math.floor((s.c - DROP) / STEP);
    const end = Math.max(PHRASE, Math.ceil((now + 1) / PHRASE) * PHRASE);
    s.stop = end;
    s.quietAt = DROP + end * STEP;
    s.releaseAt = s.quietAt + 0.45;
    return new Promise<void>((resolve) => (s.release = resolve));
  },
  // Interrupted (or after the crash): cut the music and fold straight back.
  onLeave(s) {
    cut(s);
    s.release?.();
    s.release = null;
  },
});
