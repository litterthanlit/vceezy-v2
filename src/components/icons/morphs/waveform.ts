import { defineMorph } from "./types";

// ---- groove -----------------------------------------------------------------
// A tiny step sequencer drives the bars like a level meter on loud music.
// Times are seconds on the pattern clock (0 = the morph started).

const BEAT = 0.4; // 150 bpm
const STEP = BEAT / 4; // sixteenths
const DROP = 0.26; // first downbeat: lands as the outer ring reaches the line
const PHRASE = 24; // steps per phrase (6 beats); the last beat is a fill
const LOOKBACK = 10; // steps of history that still ring out
const DOT = 0.07; // bar height in silence (fraction of full scale): a flat dash
const RIPPLE = 0.018; // kicks travel outward from the centre, one ring per RIPPLE s
const CX = 667; // logo centre x

// Logo piece order [L0, R0, L1, R1, L2, R2, L3, R3] → ring (0 = innermost), slot (left → right)
const RING = [3, 3, 2, 2, 1, 1, 0, 0];
const SLOT = [0, 7, 1, 6, 2, 5, 3, 4];

// Per ring, innermost first
const KICK = [1.2, 1, 0.72, 0.38];
const CRASH = [1.15, 1.1, 1.04, 0.98];
const SNARE = [0.4, 0.65, 0.95, 1.1];
const PAD = [0.08, 0.12, 0.16, 0.2];
const HIT = [0.34, 0.42, 0.5, 0.56]; // chance per sixteenth that a bar gets a hit of its own

// Meter: a stiff, underdamped spring per bar — instant attack with overshoot, then release
const K = 2400;
const C = 40;
const SUBSTEPS = 4;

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
  const n = Math.min(Math.floor((c - DROP) / STEP), s.stop);
  let kick = 0;
  let duck = 0;
  let perc = 0;
  for (let j = Math.max(0, n - LOOKBACK); j <= n; j++) {
    const age = c - (DROP + j * STEP);
    const b = j % PHRASE;
    const r = hash(j, slot);
    if (b === 0) {
      // crash on the one: everything slams, rippling out from the centre
      const a = age - ring * RIPPLE;
      if (a >= 0) perc += CRASH[ring] * (0.9 + 0.15 * r) * Math.exp(-a / (j === s.stop ? 0.08 : 0.14));
      continue;
    }
    if ((b & 3) === 0) {
      const a = age - ring * RIPPLE;
      if (a >= 0) {
        kick += KICK[ring] * (0.85 + 0.25 * r) * Math.exp(-a / 0.08);
        duck += Math.exp(-a / 0.16);
      }
    }
    if (b >= PHRASE - 4) {
      // fill: a roll sweeping left → right into the next downbeat
      const at = (b - (PHRASE - 4)) * 2;
      if (slot === at || slot === at + 1) perc += 1.05 * Math.exp(-age / 0.06);
      continue;
    }
    if (b % 8 === 4) {
      // backbeat snare, hitting from the outside in
      const a = age - (3 - ring) * 0.02;
      if (a >= 0) perc += SNARE[ring] * (0.6 + 0.4 * r) * Math.exp(-a / 0.07);
    }
    // every bar also bounces on its own: random sixteenth hits, full range, quick release
    if (r < HIT[ring]) perc += (0.35 + 0.7 * hash(slot, j)) * Math.exp(-age / 0.055);
  }
  // pads + a bassline drifting across the bars, ducking under every kick (sidechain pump)
  const wob = 0.5 + 0.5 * Math.sin(c * 14 + slot * 1.7) * Math.sin(c * 8.3 + slot * 2.9);
  const d = slot - (3.5 + 4 * Math.sin(c * Math.PI * 1.25));
  const pad = (PAD[ring] * (0.3 + 1.1 * wob) + 0.18 * Math.exp(-d * d * 0.4)) * (1 - 0.95 * Math.min(duck, 1));
  const bed = c < s.quietAt ? 1 : Math.exp(-(c - s.quietAt) / 0.07);
  s.kick[i] = kick;
  return DOT * (1 - 0.4 * bed) + bed * pad + kick + perc;
}

/** Cut the music where it is: nothing new fires, everything rings out to the flat line. */
function cut(s: State) {
  s.stop = Math.min(s.stop, Math.floor((s.c - DROP) / STEP));
  s.quietAt = Math.min(s.quietAt, s.c);
}

/**
 * Waveform. The logo flattens onto its centre line like an oscilloscope at
 * rest, the line breaks into dashes, and on the downbeat they slam up into
 * thin bars riding a 150 bpm groove: kicks spike the centre and ripple outward
 * while the outer bars duck and swell back, snares pop the edges, every bar
 * flicks on its own sixteenths, and a fill sweeps across into a closing
 * crash. The bars ring out to the flat line and the logo opens back out of it.
 */
export const waveform = defineMorph<State>({
  spring: { stiffness: 640, damping: 40 },
  // the flattening logo melts into beads on a liquid trace, then snaps apart crisp
  fx: { goo: 0.7 },
  stagger: 0.04,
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
    const hs = dt / SUBSTEPS;
    for (let i = 0; i < 8; i++) {
      const e = level(s, i, c);
      const target = e < 0.85 ? e : 0.85 + 0.15 * Math.tanh((e - 0.85) / 0.15);
      for (let k = 0; k < SUBSTEPS; k++) {
        s.v[i] += (K * (target - s.h[i]) - C * s.v[i]) * hs;
        s.h[i] += s.v[i] * hs;
      }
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
    s.sx = w / (1 + 0.01 * Math.abs(s.v[f.i]) * gate);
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
    s.releaseAt = s.quietAt + 0.25;
    return new Promise<void>((resolve) => (s.release = resolve));
  },
  // Interrupted (or after the crash): cut the music and fold straight back.
  onLeave(s) {
    cut(s);
    s.release?.();
    s.release = null;
  },
});
