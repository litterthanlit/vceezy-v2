import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { CENTER, transit } from "./fx";
import { defineMorph } from "./types";

const [CX, CY] = CENTER;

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
/**
 * While the melt is on, dots swell by up to this much (× their size) into beads so it can't erase
 * them; a bar sheds the swell as it rises, over about BEAD_H of cap travel, so standing bars stay thin.
 */
const BEAD = 1;
const BEAD_H = 20;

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
// Each piece holds four capsule bars, drawn at rest as round dots joined by
// zero-width seams on the centre line. A bar grows by moving the rest points
// of its top half up and of its bottom half down by the same amount: the caps
// keep their exact round shape and the sides become the straight edges between
// them. Points on CY (the seams, and any dot point right at its equator) stay
// on CY, so the seams keep zero area at every frame.
//
// The build step resamples and rotates the outline, so which bar and which
// half a rest point belongs to is worked out once here. Even resampling cuts
// the corner where a seam meets a dot, leaving the seam's last point a little
// way off the dot; once the bar stands, the edge from that point up to the cap
// would lean out into a hairline. So the seam point next to a dot is moved
// onto the dot's edge, where the bar's straight side passes through it.

interface Bars {
  /** Bar centres (x), left → right. */
  x: readonly number[];
  /** Their slots in the cluster, 0 … 31 left → right. */
  slot: readonly number[];
  /** Which bar (0 … 3) each rest point belongs to. */
  of: Uint8Array;
  /** Which way each rest point moves as its bar grows: −1 top half, 1 bottom half, 0 stays on CY. */
  dir: Int8Array;
  /** Rest x of each point (seam points next to a dot moved onto its edge). */
  rx: Float64Array;
  /** How far a cap travels from rest to full scale. */
  reach: number;
}

function need(m: MorphMeta | undefined, key: string): number {
  const v = m?.[key];
  if (typeof v !== "number") throw new Error(`waveform: piece meta is missing "${key}" — run npm run icons`);
  return v;
}
function needList(m: MorphMeta | undefined, key: string): readonly number[] {
  const v = m?.[key];
  if (typeof v !== "object") throw new Error(`waveform: piece meta is missing "${key}" — run npm run icons`);
  return v;
}

const cache = new WeakMap<MorphPiece, Bars>();

function barsOf(piece: MorphPiece): Bars {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const x = needList(m, "bars");
  const r = need(m, "r");
  const pts = piece.pts;
  const n = pts.length >> 1;
  d = { x, slot: needList(m, "slots"), of: new Uint8Array(n), dir: new Int8Array(n), rx: new Float64Array(n), reach: need(m, "h") / 2 - r };
  for (let k = 0; k < n; k++) {
    const px = pts[2 * k];
    const dy = pts[2 * k + 1] - CY;
    let j = 0;
    for (let b = 1; b < x.length; b++) if (Math.abs(px - x[b]) < Math.abs(px - x[j])) j = b;
    d.of[k] = j;
    // the build rounds to 0.1, so anything closer than that to CY is on it
    d.dir[k] = dy < -0.05 ? -1 : dy > 0.05 ? 1 : 0;
    d.rx[k] = px;
  }
  for (let k = 0; k < n; k++) {
    if (d.dir[k] || (!d.dir[(k + 1) % n] && !d.dir[(k + n - 1) % n])) continue;
    const c = x[d.of[k]];
    d.rx[k] = c + Math.sign(d.rx[k] - c) * r;
  }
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
  // per-piece scratch, set in piece(): its bars, then each bar's bead swell, cap travel and shove
  bars: Bars;
  bead: Float64Array;
  ey: Float64Array;
  dx: Float64Array;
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
    bars: { x: [], slot: [], of: new Uint8Array(0), dir: new Int8Array(0), rx: new Float64Array(0), reach: 0 },
    melt: 0,
    bead: new Float64Array(4),
    ey: new Float64Array(4),
    dx: new Float64Array(4),
    open: 1,
    sq: 0,
    mx: 0,
    my: 0,
  }),
  frame(s, t, dt, ctx) {
    const c = (s.c = t - s.t0);
    // the engine's goo strength: while anything is in flight it melts every piece, landed or not
    s.melt = 0;
    for (const p of ctx.progress) s.melt = Math.max(s.melt, transit(p));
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
    for (let j = 0; j < bars.slot.length; j++) {
      const slot = bars.slot[j];
      s.ey[j] = bars.reach * s.h[slot] * gate;
      s.bead[j] = 1 + BEAD * s.melt * Math.exp(-s.ey[j] / BEAD_H);
      // kicks shove the bars outward from the centre a touch
      s.dx[j] = (bars.x[j] - CX) * 0.035 * Math.min(s.kick[slot], 1) * gate;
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
    const b = s.bars;
    const j = b.of[k];
    const c = b.x[j];
    out[0] = c + s.dx[j] + (b.rx[k] - c) * s.bead[j];
    out[1] = CY + (y - CY) * s.bead[j] + b.dir[k] * s.ey[j];
  },
  blend(s, f, lx, ly, tx, ty, k, out) {
    const cy = f.piece.origin[1];
    const fy = cy + (ly - cy) * (1 - 0.94 * s.sq);
    out[0] = lx + (tx - lx) * s.mx;
    out[1] = fy + (ty - fy) * s.my;
    // the seams stay shut while their bars stand, and open into the crescent once they are dots
    if (!s.bars.dir[k]) out[1] = cy + (out[1] - cy) * s.open;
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
