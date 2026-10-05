import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { CENTER } from "./fx";
import { defineMorph } from "./types";

const [CX, CY] = CENTER;

// ---- groove -----------------------------------------------------------------
// A small drum pattern feeds the bars, and each bar reads it like a spectrum
// analyser does: a fast attack and a slow exponential release, no bounce
// (see https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/smoothingTimeConstant).
// The level is a smooth function of the bar's position, so neighbouring bars
// move together the way adjacent frequency bands do, with a little grain per
// band, under a bell across the cluster: the middle stands tall, the sides stay
// lower. Times are seconds on the pattern clock (0 = the morph started).

const BEAT = 0.5; // 120 bpm
const STEP = BEAT / 2; // eighths
const DROP = 0.32; // first downbeat: lands as the outer ring reaches the line
const PHRASE = 12; // steps per phrase (6 beats); the last beat is a fill
const LOOKBACK = 8; // steps of history that still ring out
const DOT = 0.05; // bar height in silence (fraction of full scale): a flat dash
const RIPPLE = 0.0125; // kicks travel outward from the centre, one bar pair per RIPPLE s
const BARS = 16; // two per piece; slot 0 … 15 left → right (see scripts/icons/morphs/waveform.mjs)
const MID = (BARS - 1) / 2;
/** Loudness across the cluster (u = −1 … 1): the centre bars stand tall, the sides stay lower. */
const bell = (u: number) => 0.4 + 0.6 * Math.exp(-2.4 * u * u);
/** Overall drive: the music sits high in the meter, so hits press into the soft clip. */
const GAIN = 1.4;
/** Levels soft-clip from here up toward full scale (1), which fits the viewBox. */
const KNEE = 0.8;
/** How much a hit can vary from band to band (fraction). */
const GRAIN = 0.22;
/** A bar in silence spreads sideways by this much (× its width) into a dash, and thins back as it rises past ~SPREAD_H. */
const SPREAD = 1;
const SPREAD_H = 0.08;

/** Meter ballistics: rise and fall time constants (s). */
const ATTACK = 0.045;
const RELEASE = 0.28;

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 0x9e37, 0x85ebca6b) ^ Math.imul(b + 0x7f4a, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

const smooth = (p: number, a: number, b: number) => {
  const u = p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a);
  return u * u * (3 - 2 * u);
};

// ---- bars --------------------------------------------------------------------
// Each piece holds two bars joined by a zero-width seam on the centre line
// (the two points on it are the logo crescent's tips). The build step
// resamples and rotates the outline, so which bar a rest point belongs to is
// worked out once here: the bar whose centre is nearest. The seam sits on CY,
// which every bar scales about, so it keeps zero area at every frame. Even
// resampling cuts the corner where the seam leaves a bar, though, and the way
// out and the way back cut it at different heights: a sliver that shows as a
// hairline once the bar stretches. So the bar points either side of the seam
// are flattened onto CY too, sliding along the bar's widest, near-vertical edge.

interface Bars {
  /** Bar centres (x), left → right. */
  x: readonly number[];
  /** Their slots in the cluster, 0 … 15 left → right. */
  slot: readonly number[];
  /** Which of the two bars (0 | 1) each rest point belongs to. */
  of: Uint8Array;
  /** Rest points held on CY: the seam and the bar corners at either end of it. */
  flat: Uint8Array;
}

function need(m: MorphMeta | undefined, key: string, length = 0) {
  const v = m?.[key];
  if (length ? typeof v !== "object" || v.length !== length : typeof v !== "number") {
    throw new Error(`waveform: piece meta is missing "${key}" — run npm run icons`);
  }
  return v as number & readonly number[];
}

const cache = new WeakMap<MorphPiece, Bars>();

function barsOf(piece: MorphPiece): Bars {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const x = need(m, "bars", 2);
  // a rest point on CY clear of both bars' widest points is on the seam
  const clear = need(m, "w") / 2 + 0.5;
  const pts = piece.pts;
  const n = pts.length >> 1;
  const of = new Uint8Array(n);
  const seam = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const px = pts[2 * k];
    of[k] = Math.abs(px - x[1]) < Math.abs(px - x[0]) ? 1 : 0;
    seam[k] = pts[2 * k + 1] === CY && Math.min(Math.abs(px - x[0]), Math.abs(px - x[1])) > clear ? 1 : 0;
  }
  const flat = new Uint8Array(n);
  for (let k = 0; k < n; k++) flat[k] = seam[k] || seam[(k + 1) % n] || seam[(k + n - 1) % n];
  d = { x, slot: need(m, "slots", 2), of, flat };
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
  /** Meter height (fraction of full scale) and velocity per bar, by slot. */
  h: Float64Array;
  v: Float64Array;
  /** Kick envelope per bar. */
  kick: Float64Array;
  /** Last step allowed to fire, and when the sustained bed falls silent. */
  stop: number;
  quietAt: number;
  release: (() => void) | null;
  releaseAt: number;
  // per-piece scratch, set in piece(): its bars, then each bar's scale and shove
  bars: Bars;
  sx: Float64Array;
  sy: Float64Array;
  dx: Float64Array;
  /** How far the seam may open toward the logo (0 while the bars stand). */
  open: number;
  sq: number;
  mx: number;
  my: number;
}

/** Target meter level for the bar in `slot` at pattern time c (before soft clipping). */
function level(s: State, slot: number, c: number) {
  s.kick[slot] = 0;
  if (c < DROP) return DOT * (DROP - c < 0.07 ? 0.6 : 1); // silence, with an inhale right before the drop
  // −1 … 1 across the bars: the centre is the low end, where the kick lives
  const u = (slot - MID) / MID;
  const centre = 1 - 0.55 * u * u;
  const edge = 0.35 + 0.65 * u * u;
  // kicks reach each bar pair one RIPPLE after the pair inside it
  const ring = Math.abs(slot - MID) - 0.5;
  const n = Math.min(Math.floor((c - DROP) / STEP), s.stop);
  let kick = 0;
  let duck = 0;
  let perc = 0;
  for (let j = Math.max(0, n - LOOKBACK); j <= n; j++) {
    const age = c - (DROP + j * STEP);
    const b = j % PHRASE;
    const a = age - ring * RIPPLE;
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
  // the music between hits: a smooth spectrum drifting across the bars, with a finer ripple
  // so neighbours differ a little, ducking under every kick
  const flow = 0.5 + 0.5 * Math.sin(c * 2.6 + u * 2.6) * Math.sin(c * 1.7 - u * 1.75);
  const detail = 0.8 + 0.2 * Math.sin(c * 4.3 + slot * 1.3);
  const body = (0.05 + 0.32 * flow * flow) * detail * (0.6 + 0.4 * centre) * (1 - 0.75 * Math.min(duck, 1));
  const bed = c < s.quietAt ? 1 : Math.exp(-(c - s.quietAt) / 0.12);
  s.kick[slot] = kick;
  return DOT * (1 - 0.4 * bed) + GAIN * bell(u) * (bed * body + kick + perc);
}

/** Cut the music where it is: nothing new fires, everything rings out to the flat line. */
function cut(s: State) {
  s.stop = Math.min(s.stop, Math.floor((s.c - DROP) / STEP));
  s.quietAt = Math.min(s.quietAt, s.c);
}

/**
 * Waveform. The logo flattens onto its centre line like an oscilloscope at
 * rest, the line breaks into sixteen dashes (two per crescent), and on the
 * downbeat they rise into tall bars, highest in the middle, reading a 120 bpm
 * groove like a spectrum analyser: kicks lift the centre and ripple outward
 * while the music between them drifts across the bars and ducks under each
 * kick, offbeat snares answer from the edges, and a fill sweeps across into a
 * closing crash. Every bar rises fast and falls slowly, with no bounce. The
 * bars ring out to the flat line and the logo opens back out of it.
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
    h: new Float64Array(BARS).fill(DOT),
    v: new Float64Array(BARS),
    kick: new Float64Array(BARS),
    stop: Infinity,
    quietAt: Infinity,
    release: null,
    releaseAt: 0,
    bars: { x: [CX, CX], slot: [0, 0], of: new Uint8Array(0), flat: new Uint8Array(0) },
    sx: new Float64Array(2),
    sy: new Float64Array(2),
    dx: new Float64Array(2),
    open: 1,
    sq: 0,
    mx: 0,
    my: 0,
  }),
  frame(s, t, dt) {
    const c = (s.c = t - s.t0);
    s.dir += ((s.leaving ? 1 : 0) - s.dir) * (1 - Math.exp(-dt / 0.06));
    for (let i = 0; i < BARS; i++) {
      const e = level(s, i, c);
      const target = e < KNEE ? e : KNEE + (1 - KNEE) * Math.tanh((e - KNEE) / (1 - KNEE));
      const prev = s.h[i];
      const tau = target > prev ? ATTACK : RELEASE;
      s.h[i] += (target - prev) * (dt ? 1 - Math.exp(-dt / tau) : 0);
      s.v[i] = dt ? (s.h[i] - prev) / dt : 0;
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
    for (let j = 0; j < 2; j++) {
      const slot = bars.slot[j];
      const h = DOT + (s.h[slot] - DOT) * gate;
      s.sy[j] = h;
      // squash and stretch: short bars spread into dashes, fast ones thin out
      s.sx[j] = (1 + SPREAD * Math.exp(-(h - DOT) / SPREAD_H)) / (1 + 0.04 * Math.abs(s.v[slot]) * gate);
      // kicks shove the bars outward from the centre a touch
      s.dx[j] = (bars.x[j] - CX) * 0.035 * Math.min(s.kick[slot], 1) * gate;
    }
    // Arriving, the logo flattens onto the centre line first, then the line breaks into bars.
    // Leaving, the bars drop onto the line, then each crescent grows out of its dash as it
    // travels — the inner rings open first, so this keeps them clear of the outer ones.
    const q = f.amt;
    const d = s.dir;
    s.sq = smooth(q, 0, 0.5) * (1 - d) + smooth(q, 0.1, 0.75) * d;
    s.mx = smooth(q, 0.15, 0.85) * (1 - d) + smooth(q, 0.05, 0.8) * d;
    s.my = smooth(q, 0.5, 1) * (1 - d) + smooth(q, 0.55, 1) * d;
  },
  point(s, _f, x, y, k, out) {
    const j = s.bars.of[k];
    const ox = s.bars.x[j];
    out[0] = ox + s.dx[j] + (x - ox) * s.sx[j];
    out[1] = s.bars.flat[k] ? CY : CY + (y - CY) * s.sy[j];
  },
  blend(s, f, lx, ly, tx, ty, k, out) {
    const cy = f.piece.origin[1];
    const fy = cy + (ly - cy) * (1 - 0.94 * s.sq);
    out[0] = lx + (tx - lx) * s.mx;
    out[1] = fy + (ty - fy) * s.my;
    // the seam stays shut while its bars stand, and opens into the crescent's tips once they are dashes
    if (s.bars.flat[k]) out[1] = cy + (out[1] - cy) * s.open;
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
