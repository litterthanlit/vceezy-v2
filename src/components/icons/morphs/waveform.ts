import type { MorphPiece } from "../logo-morph-data";
import { bead, dotPose, dotRow, meltOf, need, needList, placeDot, type DotPose, type DotRow } from "./dots";
import { defineMorph } from "./types";

// ---- groove -----------------------------------------------------------------
// A small drum pattern plays the bars the way Siri's wave plays a voice. Every
// hit launches lobes: sine crests a few bars wide, pinched to a point at each
// end, that swell in about a tenth of a second and die away over a few
// tenths. Most hits split into two lobes that run apart, so the lobes slide
// sideways, bounce off the ends of the cluster and cross the lobes of other
// hits, adding up where they meet. Under the hits two slow lobes wander back
// and forth, so the wave keeps flowing between beats. A bar's level is the sum
// of the lobes over it, under a bell across the cluster: the middle stands
// tall and the ends pinch down toward dots. Every lobe is a closed-form
// function of the pattern clock, so the motion is fast but can't jitter.
// Times are seconds on the pattern clock (0 = the morph started); places are
// u, −1 … 1 across the bars.

const BEAT = 0.5; // 120 bpm
const STEP = BEAT / 2; // eighths
const DROP = 0.32; // first downbeat: lands as the outer ring reaches the line
const PHRASE = 12; // steps per phrase (6 beats); the last eighth is a fill
const BARS = 32; // four per piece; slot 0 … 31 left → right (see scripts/icons/morphs/waveform.mjs)
const MID = (BARS - 1) / 2;
/** Levels soft-clip from here up toward full scale (1), which fits the viewBox. */
const KNEE = 0.8;
/** Levels are raised to this power, so the quiet between lobes sinks toward dots and each lobe stands apart. */
const CONTRAST = 1.3;
/** Meter smoothing, rise and fall (s): keeps the bars continuous when the clock restarts on re-entry. */
const ATTACK = 0.03;
const RELEASE = 0.07;

/** Rise time constant of a lobe (s): it swells to its top in about a tenth of a second, starting flat so it never kicks. */
const RISE = 0.045;
/** How fast a split's two lobes run apart (u/s), and how much that varies from hit to hit. */
const SPLIT = 1.7;
const SPLIT_VARY = 0.5;

/** A voice of the pattern: what its hit launches. */
interface Hit {
  /** Height of the lobes together, before they part. */
  a: number;
  /** Half-width of each lobe (u). */
  w: number;
  /** How fast it dies away (s). */
  fall: number;
}
const ONE: Hit = { a: 1.3, w: 0.5, fall: 0.42 };
/** The closing crash dies faster, so the bars are dots again by the time the logo opens. */
const LAST: Hit = { ...ONE, fall: 0.22 };
const KICK: Hit = { a: 1.5, w: 0.3, fall: 0.36 };
const SNARE: Hit = { a: 1.3, w: 0.26, fall: 0.3 };
const HAT: Hit = { a: 0.7, w: 0.2, fall: 0.2 };
/** The fill is one lobe that sweeps in from the left into the next downbeat, at FILL_V u/s. */
const FILL: Hit = { a: 0.9, w: 0.3, fall: 0.3 };
const FILL_V = 3;
/** Steps of history that still ring out: by then even the longest fall has died to 0.2% of its top. */
const LOOKBACK = 10;

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 0x9e37, 0x85ebca6b) ^ Math.imul(b + 0x7f4a, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

const smooth = (p: number, a: number, b: number) => {
  const u = p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a);
  return u * u * (3 - 2 * u);
};

/** Siri's attenuation: flat through the middle, pinched to nothing by x = ±2. */
const att = (x: number) => (4 / (4 + x ** 4)) ** 4;
/** Loudness across the cluster: the middle stands tall, the ends pinch down toward dots. */
const bell = (u: number) => 0.06 + 0.94 * att(1.5 * u);

/** A lobe's profile across its width (d = −1 … 1): a sine crest, pinched to a point at each end. */
const crest = (d: number) => (d > -1 && d < 1 ? Math.cos((Math.PI / 2) * d) : 0);

/** A lobe's height `a` s after launch, peaking at 1: (1 − e^(−a/RISE))² e^(−a/fall), normalised. */
function swell(a: number, fall: number) {
  if (a <= 0) return 0;
  const r = RISE / fall;
  const x = r / (2 + r); // the envelope peaks where e^(−a/RISE) = x
  return ((1 - Math.exp(-a / RISE)) ** 2 * Math.exp(-a / fall)) / ((1 - x) ** 2 * x ** r);
}

/** Folds a place onto −1 … 1 as if it bounced off both ends. */
const fold = (p: number) => {
  const q = (((p + 1) % 4) + 4) % 4;
  return q < 2 ? q - 1 : 3 - q;
};

/** One lobe: launched `at` at place x, sliding at v (u/s), with its hit's height, half-width and fall. */
interface Lobe {
  at: number;
  x: number;
  v: number;
  a: number;
  w: number;
  fall: number;
}

/** The flow under the hits at u: two slow lobes wandering back and forth, breathing. */
function flow(u: number, c: number) {
  const a = (0.22 + 0.1 * Math.sin(2.3 * c + 1)) * crest((u - 0.48 * Math.sin(1.15 * c)) / 0.3);
  const b = (0.18 + 0.1 * Math.sin(1.7 * c)) * crest((u + 0.52 * Math.sin(0.83 * c + 2)) / 0.26);
  return a + b;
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
  /** The lobes still ringing this frame: the first `n` of a fixed pool, refilled in frame(). */
  lobes: Lobe[];
  n: number;
  /** Last step allowed to fire, and when the flow falls silent. */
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

function addLobe(s: State, at: number, x: number, v: number, a: number, h: Hit) {
  const L = s.lobes[s.n++];
  L.at = at;
  L.x = x;
  L.v = v;
  L.a = a;
  L.w = h.w;
  L.fall = h.fall;
}

/** The lobes step j launched: its hit split into two that run apart, a little unevenly, or the fill's sweep. */
function launch(s: State, j: number) {
  const at = DROP + j * STEP;
  const b = j % PHRASE;
  const r = (n: number) => hash(j, n);
  if (b === PHRASE - 1) return addLobe(s, at, -0.9, FILL_V, FILL.a, FILL);
  // where it lands: the one in the middle, kicks near it, snares out to one side, hats anywhere
  const side = r(0) < 0.5 ? -1 : 1;
  const [hit, x] =
    b === 0
      ? [j === s.stop ? LAST : ONE, 0]
      : b % 2 === 0
        ? [KICK, 0.35 * side * r(1)]
        : b % 4 === 3
          ? [SNARE, 0.45 * side]
          : [HAT, 1.4 * r(1) - 0.7];
  const share = 0.5 + 0.16 * (2 * r(2) - 1);
  const v = SPLIT + SPLIT_VARY * r(3);
  addLobe(s, at, x, v * (1 + 0.15 * r(4)), hit.a * share, hit);
  addLobe(s, at, x, -v * (1 + 0.15 * r(5)), hit.a * (1 - share), hit);
}

/** The wave's level at u, before the bell, contrast and soft clip: every ringing lobe there, plus the flow. */
function level(s: State, u: number, c: number) {
  let e = 0;
  for (let i = 0; i < s.n; i++) {
    const L = s.lobes[i];
    const a = c - L.at;
    e += L.a * swell(a, L.fall) * crest((u - fold(L.x + L.v * a)) / L.w);
  }
  const quiet = c < s.quietAt ? 1 : Math.exp(-(c - s.quietAt) / 0.12);
  return e + quiet * smooth(c, DROP, DROP + 0.3) * flow(u, c);
}

/** Cut the music where it is: nothing new fires, everything rings out to the row of dots. */
function cut(s: State) {
  s.stop = Math.min(s.stop, Math.floor((s.c - DROP) / STEP));
  s.quietAt = Math.min(s.quietAt, s.c);
}

/**
 * Waveform. The logo flattens onto its centre line like an oscilloscope at
 * rest, the line breaks into a row of dots (four per crescent), and on the
 * downbeat they rise into tall round-ended bars, highest in the middle, and
 * play a 120 bpm groove like Siri's wave seen as a bar meter: each hit swells
 * a lobe of bars that splits in two, the halves sliding apart, bouncing off
 * the ends and crossing the lobes of other hits, while a slow flow wanders
 * underneath; a fill sweeps across into a closing crash. The bars ring out
 * to dots and the logo opens back out of the line.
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
    lobes: Array.from({ length: 2 * (LOOKBACK + 1) }, () => ({ at: 0, x: 0, v: 0, a: 0, w: 1, fall: 1 })),
    n: 0,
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
    s.n = 0;
    const now = Math.min(Math.floor((c - DROP) / STEP), s.stop);
    for (let j = Math.max(0, now - LOOKBACK); j <= now; j++) launch(s, j);
    for (let i = 0; i < BARS; i++) {
      const u = (i - MID) / MID;
      const e = c < DROP ? 0 : (bell(u) * level(s, u, c)) ** CONTRAST; // silence before the drop: a row of dots
      const target = e < KNEE ? e : KNEE + (1 - KNEE) * Math.tanh((e - KNEE) / (1 - KNEE));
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
      pose.x[j] = bars.row.x[j];
      pose.h[j] = bars.reach * s.h[bars.slot[j]] * gate;
      pose.s[j] = bead(s.melt, pose.h[j]);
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
