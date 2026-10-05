import { defineMorph } from "./types";

// ---- groove -----------------------------------------------------------------
// A small drum pattern feeds the bars, and each bar reads it like a spectrum
// analyser does: a fast attack and a slow exponential release, no bounce
// (see https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/smoothingTimeConstant).
// The level is a smooth function of the bar's position, so neighbouring bars
// move together the way adjacent frequency bands do. Times are seconds on the
// pattern clock (0 = the morph started).

const BEAT = 0.5; // 120 bpm
const STEP = BEAT / 2; // eighths
const DROP = 0.32; // first downbeat: lands as the outer ring reaches the line
const PHRASE = 12; // steps per phrase (6 beats); the last beat is a fill
const LOOKBACK = 8; // steps of history that still ring out
const DOT = 0.07; // bar height in silence (fraction of full scale): a flat dash
const RIPPLE = 0.025; // kicks travel outward from the centre, one ring per RIPPLE s
const CX = 667; // logo centre x

// Logo piece order [L0, R0, L1, R1, L2, R2, L3, R3] → ring (0 = innermost), slot (left → right)
const RING = [3, 3, 2, 2, 1, 1, 0, 0];
const SLOT = [0, 7, 1, 6, 2, 5, 3, 4];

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

interface State {
  /** Pattern clock: engine time minus `t0`. Restarted when the morph is re-entered mid-leave. */
  c: number;
  t0: number;
  leaving: boolean;
  /** 0 = transit paths for arriving, 1 = for leaving; eased so an interrupted transit never jumps. */
  dir: number;
  /** Meter height (fraction of full scale) and velocity per piece. */
  h: Float64Array;
  v: Float64Array;
  /** Kick envelope per piece. */
  kick: Float64Array;
  /** Last step allowed to fire, and when the sustained bed falls silent. */
  stop: number;
  quietAt: number;
  release: (() => void) | null;
  releaseAt: number;
  // per-piece scratch, set in piece()
  sx: number;
  sy: number;
  dx: number;
  sq: number;
  mx: number;
  my: number;
}

/** Target meter level for piece i at pattern time c (before soft clipping). */
function level(s: State, i: number, c: number) {
  s.kick[i] = 0;
  if (c < DROP) return DOT * (DROP - c < 0.07 ? 0.6 : 1); // silence, with an inhale right before the drop
  const ring = RING[i];
  const slot = SLOT[i];
  // −1 … 1 across the bars: the centre is the low end, where the kick lives
  const u = (slot - 3.5) / 3.5;
  const centre = 1 - 0.55 * u * u;
  const edge = 0.35 + 0.65 * u * u;
  const n = Math.min(Math.floor((c - DROP) / STEP), s.stop);
  let kick = 0;
  let duck = 0;
  let perc = 0;
  for (let j = Math.max(0, n - LOOKBACK); j <= n; j++) {
    const age = c - (DROP + j * STEP);
    const b = j % PHRASE;
    const a = age - ring * RIPPLE;
    if (a < 0) continue;
    if (b === 0) {
      // the one: a soft crash lifts every bar, rippling out from the centre
      perc += 0.9 * (0.85 + 0.15 * centre) * Math.exp(-a / (j === s.stop ? 0.18 : 0.3));
      duck += Math.exp(-a / 0.3);
      continue;
    }
    if (b % 2 === 0) {
      kick += 0.95 * centre * (0.9 + 0.1 * hash(j, 0)) * Math.exp(-a / 0.14);
      duck += Math.exp(-a / 0.25);
    } else if (b >= PHRASE - 2) {
      // fill: a sweep rising left → right into the next downbeat
      perc += 0.55 * (0.4 + 0.6 * (slot / 7)) * Math.exp(-age / 0.12);
    } else if (b % 4 === 3) {
      // offbeat snare: the outer bars answer the kick
      perc += 0.55 * edge * Math.exp(-age / 0.14);
    }
  }
  // the music between hits: a smooth spectrum drifting across the bars, ducking under every kick
  const flow = 0.5 + 0.5 * Math.sin(c * 2.6 + slot * 0.75) * Math.sin(c * 1.7 - slot * 0.5);
  const body = (0.05 + 0.32 * flow * flow) * (0.6 + 0.4 * centre) * (1 - 0.75 * Math.min(duck, 1));
  const bed = c < s.quietAt ? 1 : Math.exp(-(c - s.quietAt) / 0.12);
  s.kick[i] = kick;
  return DOT * (1 - 0.4 * bed) + bed * body + kick + perc;
}

/** Cut the music where it is: nothing new fires, everything rings out to the flat line. */
function cut(s: State) {
  s.stop = Math.min(s.stop, Math.floor((s.c - DROP) / STEP));
  s.quietAt = Math.min(s.quietAt, s.c);
}

/**
 * Waveform. The logo flattens onto its centre line like an oscilloscope at
 * rest, the line breaks into dashes, and on the downbeat they rise into bars
 * reading a 120 bpm groove like a spectrum analyser: kicks lift the centre and
 * ripple outward while the music between them drifts across the bars and
 * ducks under each kick, offbeat snares answer from the edges, and a fill
 * sweeps across into a closing crash. Every bar rises fast and falls slowly,
 * with no bounce. The bars ring out to the flat line and the logo opens back
 * out of it.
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
    h: new Float64Array(8).fill(DOT),
    v: new Float64Array(8),
    kick: new Float64Array(8),
    stop: Infinity,
    quietAt: Infinity,
    release: null,
    releaseAt: 0,
    sx: 1,
    sy: 1,
    dx: 0,
    sq: 0,
    mx: 0,
    my: 0,
  }),
  frame(s, t, dt) {
    const c = (s.c = t - s.t0);
    s.dir += ((s.leaving ? 1 : 0) - s.dir) * (1 - Math.exp(-dt / 0.06));
    for (let i = 0; i < 8; i++) {
      const e = level(s, i, c);
      const target = e < 0.85 ? e : 0.85 + 0.15 * Math.tanh((e - 0.85) / 0.15);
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
    // soft cap so peak overshoot never leaves the viewBox
    const raw = Math.max(s.h[f.i], 0.04);
    const capped = raw < 1.1 ? raw : 1.1 + 0.1 * Math.tanh((raw - 1.1) / 0.1);
    // a bar only rises once its piece has (nearly) landed, so transit is always logo ↔ line
    const gate = smooth(f.amt, 0.6, 1);
    const h = DOT + (capped - DOT) * gate;
    s.sy = h;
    // squash and stretch: short bars spread into dashes, tall or fast ones thin out
    const w = h < 1 ? 1 + 0.6 * (1 - h) ** 3 : 1 - 0.4 * (h - 1);
    s.sx = w / (1 + 0.04 * Math.abs(s.v[f.i]) * gate);
    // kicks shove the bars outward from the centre a touch
    s.dx = (f.piece.origin[0] - CX) * 0.035 * Math.min(s.kick[f.i], 1) * gate;
    // Arriving, the logo flattens onto the centre line first, then the line breaks into bars.
    // Leaving, the bars drop onto the line, then each crescent grows out of its dash as it
    // travels — the inner rings open first, so this keeps them clear of the outer ones.
    const q = f.amt;
    const d = s.dir;
    s.sq = smooth(q, 0, 0.5) * (1 - d) + smooth(q, 0.1, 0.75) * d;
    s.mx = smooth(q, 0.15, 0.85) * (1 - d) + smooth(q, 0.05, 0.8) * d;
    s.my = smooth(q, 0.5, 1) * (1 - d) + smooth(q, 0.55, 1) * d;
  },
  point(s, f, x, y, _k, out) {
    const [ox, oy] = f.piece.origin;
    out[0] = ox + s.dx + (x - ox) * s.sx;
    out[1] = oy + (y - oy) * s.sy;
  },
  blend(s, f, lx, ly, tx, ty, _k, out) {
    const cy = f.piece.origin[1];
    const fy = cy + (ly - cy) * (1 - 0.94 * s.sq);
    out[0] = lx + (tx - lx) * s.mx;
    out[1] = fy + (ty - fy) * s.my;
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
