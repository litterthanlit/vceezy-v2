import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { CENTER } from "./fx";
import { defineMorph, type Vec } from "./types";

/**
 * Bass: the logo redrawn as a clean speaker icon — ((( ◉ ))). Three waves per
 * side (arcs of the logo's own ellipses, one uniform width, round caps), a
 * ring for the surround and a round dust cap, all from
 * scripts/icons/morphs/bass.mjs via each piece's `meta`.
 *
 * In: the outer crescents thin into their arcs and part a touch; ")" sinks
 * into a point at the centre; "(" thins into a stroke along its own curve and
 * closes round the right into the ring; the cap blooms out through it. The
 * driver draws in as it forms and its first KICK lands on arrival.
 *
 * Hold: a drum pattern (~125 bpm) drives the cone like a real driver: before a
 * big hit it draws in, then snaps out (~40 ms to peak) and rings back past rest
 * like a spring — the cap punches out and swells, the surround stretches thin,
 * the driver jolts. Each hit sends a pressure wave out through the arcs: each
 * kicks outward, thickens and reaches a little further round, the innermost
 * first and each next one a beat of LAG later, then overshoots and settles.
 * Ghost notes keep it moving between the big hits, and a slow breath runs out
 * through the arcs. Every hit is an analytic, smooth response of the pattern
 * clock, so the motion is fast but never jitters, and nothing fires halfway:
 * a hit that has started drawing in always plays out.
 *
 * Out: a natural exit plays on to the next big hit and starts home on its
 * punch, while that pressure wave is still running out: the ring opens back
 * into "(" and the cap swells back into ")", and the arcs fatten back into
 * the logo's crescents just behind them. Interrupted, the music is cut where
 * it is and rings out while everything flies home.
 *
 * The transit runs on one real-time clock (u) that a turn-round simply
 * reverses; the engine's springs only time the morph.
 */

const [CX, CY] = CENTER;
const D = Math.PI / 180;

// ---- groove ------------------------------------------------------------------------
// Times are seconds on the pattern clock (0 = the morph started).

/** One eighth at ~125 bpm. */
const STEP = 0.24;
/** Hit strengths per eighth over one bar: BOOM . tk ba BOOM . tk . */
const PATTERN = [1, 0, 0.25, 0.5, 0.9, 0, 0.3, 0];
/** Hits at least this strong draw the cone in first. */
const BIG = 0.85;
/** The cone draws in over this long before a big hit, this deep (× the hit). */
const ANT = 0.12;
const INHALE = 0.45;
/** ...and lets go of the breath this fast (s) as it snaps out. */
const LET_GO = 0.015;
/**
 * Cone response to a hit: a damped spring, ~40 ms to its peak, then one
 * rebound past rest and a small second push (decay 1/s, ringing rad/s).
 */
const DECAY = 10;
const RING_W = 2 * Math.PI * 5.2;
const PEAK_T = Math.atan(RING_W / DECAY) / RING_W;
const PEAK = Math.exp(-DECAY * PEAK_T) * Math.sin(RING_W * PEAK_T);
/** Hits older than this have rung out (s). */
const LOOKBACK = 0.8;
/** A slow breath between hits: depth (× a hit) and rate (Hz). */
const BREATH = 0.05;
const BREATH_HZ = 0.55;

/** Cone excursion → driver: jolt (× size), cap punch / suck (× radius), surround width (× stroke). */
const JOLT = 0.05;
const CAP_PUNCH = 0.4;
const CAP_SUCK = 0.3;
const SURROUND = 0.25;

/** The pressure wave reaches each arc this much later than the one inside it (s). */
const LAG = 0.04;
/** Per arc (inner → outer): outward kick at the apex (logo units per unit of cone), and its slow breath (units). */
const PUSH = [24, 30, 36];
const DRIFT = 3;
/**
 * The kick bows each arc out: full push at the apex, this share of it at the
 * tips, where neighbouring arcs run closest — so the pressure wave can't
 * close a gap before the next arc has started to move.
 */
const TIP_PUSH = 0.2;
/** On a kick the arcs thicken (× stroke) and reach further round (deg of their ellipse); drawn in they thin a touch. */
const THICK = 0.3;
const THIN = 0.15;
const REACH = 3;

// ---- transit -------------------------------------------------------------------------

/** Seconds the transit takes at full pace, in and out. */
const IN_S = 0.5;
const OUT_S = 0.42;
/** The clock's pace eases toward its new direction with this time constant (s): a turn-round reverses, never stalls or lurches. */
const TURN_S = 0.03;
/** Within this much of the end it is heading for, the clock slows (to a quarter pace), so everything lands instead of slamming. */
const END_EASE = 0.06;
/** Leaving, u stays below this × the engine's progress, so it is home before the engine swaps the exact logo paths back in. */
const HOME_LEAD = 6;

/** In, as windows of the clock. An interrupted entry plays them backwards. */
const T = {
  waves: [0, 0.7], // the crescents thin into their arcs and pick up the live hold...
  part: [0, 0.6], // ...parting outward on the way
  form: [0, 0.25], // "(" thins into a stroke along its own curve...
  close: [0.1, 0.85], // ...which closes round the right into the ring
  sink: [0, 0.28], // ")" sinks into a point at the centre...
  bloom: [0.3, 0.97], // ...and the cap blooms out of it, punching past full size
  draw: [0.1, 1], // the driver forms drawn in, then opens to full size
} as const;
const PART = 0.05;
const DRAW = 0.1;
const BLOOM_OVER = 0.35;
/**
 * Out, as windows of the way home (x = 1 − u), each replaying its entry
 * backwards: the ring opens into "(" and the cap swells into ")" first, and
 * the arcs fatten back into the crescents just behind them, parting a touch
 * as they land — the change ripples outward, as it does on the way in.
 */
const OUT = { waves: [0.15, 1], part: [0.3, 1], ring: [0, 0.7], cap: [0, 0.85] } as const;
const OUT_PART = 0.03;
/** The first hit lands as the transit clock reaches this, so the speaker kicks itself into existence. */
const ARRIVE = 0.95;
const DROP = ARRIVE * IN_S;
/** A natural exit starts home this long after its last hit, on the punch. */
const EXIT_AFTER = 0.05;

// ---- helpers ------------------------------------------------------------------------------

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};
const win = (p: number, w: readonly [number, number]) => smooth((p - w[0]) / (w[1] - w[0]));
/** sin² hump over the window, 0 outside. */
const hump = (p: number, w: readonly [number, number]) => {
  if (p <= w[0] || p >= w[1]) return 0;
  const s = Math.sin((Math.PI * (p - w[0])) / (w[1] - w[0]));
  return s * s;
};
/** The entry clock an element replays on the way out, over its own window [start, end] of the way home. */
const outClock = (u: number, w: readonly [number, number]) => 1 - clamp01((1 - u - w[0]) / (w[1] - w[0]));

function need(m: MorphMeta | undefined, key: string): number {
  const v = m?.[key];
  if (typeof v !== "number") throw new Error(`bass: piece meta is missing "${key}" — run npm run icons`);
  return v;
}
function needList(m: MorphMeta | undefined, key: string): readonly number[] {
  const v = m?.[key];
  if (typeof v !== "object") throw new Error(`bass: piece meta is missing "${key}" — run npm run icons`);
  return v;
}

// ---- strokes (mirrors scripts/icons/morphs/bass.mjs) -----------------------------------------

/**
 * A stroke along an ellipse arc: centre, semi-axes, middle and half-span of
 * its angle (deg), width, and a push along its normal — `off` everywhere plus
 * `bow` more at the middle of the arc, easing off toward the ends.
 */
interface Stroke {
  cx: number;
  cy: number;
  a: number;
  b: number;
  mid: number;
  half: number;
  w: number;
  off: number;
  bow: number;
}
const newStroke = (): Stroke => ({ cx: 0, cy: 0, a: 1, b: 1, mid: 0, half: 0, w: 0, off: 0, bow: 0 });

/** Points on each round cap (see bass.mjs). */
const CAP_PTS = 14;

/** The point at layout entry (s, ct, sn) of stroke st: centreline(s) + w/2·(ct·tangent + sn·normal), pushed off along the normal. */
function strokePoint(st: Stroke, s: number, ct: number, sn: number, out: Vec) {
  const f = (st.mid + (2 * s - 1) * st.half) * D;
  const c = Math.cos(f);
  const si = Math.sin(f);
  const nl = Math.hypot(st.b * c, st.a * si);
  const nx = (st.b * c) / nl;
  const ny = (st.a * si) / nl;
  // tangent in the direction of travel, flipped at the start cap so it points out of the stroke
  const dir = s === 0 && ct !== 0 ? -1 : 1;
  const h = st.w / 2;
  const bow = Math.sin(Math.PI * s);
  const n = st.off + st.bow * bow * bow + h * sn;
  out[0] = st.cx + st.a * c + n * nx - h * ct * ny * dir;
  out[1] = st.cy + st.b * si + n * ny + h * ct * nx * dir;
}

// ---- per-piece static data (built once per piece, lazily) ------------------------------------

interface StrokeData {
  role: "wave" | "ring";
  /** Waves: 0 = innermost (L2/R2) … 2 = outermost (L0/R0). */
  slot: number;
  rest: Stroke;
  /** Ring: the logo L3 midline arc it forms from — centre x, semi-axes, half-span. */
  proto: readonly number[];
  /** Each rest point's place on the stroke: along (0..1), along the tangent, along the normal (× half width). */
  s: Float64Array;
  ct: Float64Array;
  sn: Float64Array;
}

interface CapData {
  role: "cap";
  r: number;
  /** The logo piece's centroid (where ")" sinks from). */
  lx: number;
  ly: number;
}

type PieceData = StrokeData | CapData;

const cache = new WeakMap<MorphPiece, PieceData>();
const scratch: Vec = [0, 0];

function pieceData(piece: MorphPiece, logo: readonly number[]): PieceData {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const role = m?.role;
  if (role === "wave" || role === "ring") d = strokeData(role, m, piece.pts);
  else if (role === "cap") d = capData(m, logo);
  else throw new Error(`bass: unknown piece role "${String(role)}" — run npm run icons`);
  cache.set(piece, d);
  return d;
}

/**
 * The stroke's layout, as bass.mjs lays it out: outer edge s 0 → 1, end cap,
 * inner edge 1 → 0, start cap. The build step then rotates (and maybe
 * reverses) it to line up with the logo, so here the layout is matched back
 * onto the generated points — which doubles as the development check that
 * this file still mirrors bass.mjs.
 */
function strokeData(role: "wave" | "ring", m: MorphMeta | undefined, pts: readonly number[]): StrokeData {
  const n = pts.length >> 1;
  const edge = (n - 2 * CAP_PTS) / 2;
  const ls = new Float64Array(n);
  const lc = new Float64Array(n);
  const ln = new Float64Array(n);
  let k = 0;
  const put = (s: number, th: number) => {
    ls[k] = s;
    lc[k] = Math.abs(th) === 90 ? 0 : Math.cos(th * D);
    ln[k++] = Math.sin(th * D);
  };
  for (let i = 0; i < edge; i++) put(i / (edge - 1), 90);
  for (let j = 1; j <= CAP_PTS; j++) put(1, 90 - (180 * j) / (CAP_PTS + 1));
  for (let i = edge - 1; i >= 0; i--) put(i / (edge - 1), -90);
  for (let j = 1; j <= CAP_PTS; j++) put(0, -90 + (180 * j) / (CAP_PTS + 1));

  const rest: Stroke = {
    cx: need(m, "cx"),
    cy: need(m, "cy"),
    a: need(m, "a"),
    b: need(m, "b"),
    mid: need(m, "mid"),
    half: need(m, "half"),
    w: need(m, "w"),
    off: 0,
    bow: 0,
  };
  const gx = new Float64Array(n);
  const gy = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    strokePoint(rest, ls[j], lc[j], ln[j], scratch);
    gx[j] = scratch[0];
    gy[j] = scratch[1];
  }
  // point k of the piece is layout entry (shift + dir·k) mod n: pick the closest fit
  let best = Infinity;
  let bs = 0;
  let bd = 1;
  for (const dir of [1, -1]) {
    for (let shift = 0; shift < n; shift++) {
      let worst = 0;
      for (let q = 0; q < n && worst < best; q++) {
        const j = (((shift + dir * q) % n) + n) % n;
        worst = Math.max(worst, Math.hypot(pts[2 * q] - gx[j], pts[2 * q + 1] - gy[j]));
      }
      if (worst < best) {
        best = worst;
        bs = shift;
        bd = dir;
      }
    }
  }
  if (process.env.NODE_ENV !== "production" && best > 0.2) {
    console.error(`bass: the stroke layout is ${best.toFixed(2)} units off the generated ${role} outline at rest — bass.ts no longer mirrors scripts/icons/morphs/bass.mjs`);
  }
  const d: StrokeData = {
    role,
    slot: role === "wave" ? need(m, "slot") : 0,
    rest,
    proto: role === "ring" ? needList(m, "proto") : [],
    s: new Float64Array(n),
    ct: new Float64Array(n),
    sn: new Float64Array(n),
  };
  for (let q = 0; q < n; q++) {
    const j = (((bs + bd * q) % n) + n) % n;
    d.s[q] = ls[j];
    d.ct[q] = lc[j];
    d.sn[q] = ln[j];
  }
  return d;
}

function capData(m: MorphMeta | undefined, logo: readonly number[]): CapData {
  const n = logo.length >> 1;
  let lx = 0;
  let ly = 0;
  for (let k = 0; k < n; k++) {
    lx += logo[2 * k];
    ly += logo[2 * k + 1];
  }
  return { role: "cap", r: need(m, "r"), lx: lx / n, ly: ly / n };
}

// ---- the groove -------------------------------------------------------------------------------

interface State {
  /** Pattern clock: engine time minus t0. */
  c: number;
  t0: number;
  /** Last step allowed to fire, and step ranges muted by an interrupt that was taken back. */
  stop: number;
  mute: [number, number][];
  /** A natural exit is waiting for the pattern clock to reach this. */
  releaseAt: number;
  release: (() => void) | null;
  leaving: boolean;
  /** Cone excursion now, and as each arc feels it (the pressure wave, LAG apart). */
  cone: number;
  felt: Float64Array;
  /** Transit clock (0 = logo, 1 = speaker), its pace (1/s), and whether it plays the way-home choreography. */
  u: number;
  uv: number;
  out: boolean;
  // per piece, set in piece() for point() / blend()
  d: PieceData | null;
  /** The live stroke (rest stroke mapped through the hold), and the transit's stroke for the ring. */
  live: Stroke;
  tr: Stroke;
  /** Cap: live radius ratio. */
  ck: number;
  /** Transit: hold weight / cap stage, form blend (ring), scale about the centre. */
  g: number;
  e: number;
  m: number;
  sink: boolean;
}

const firstStep = (c: number) => Math.floor((c + ANT - DROP) / STEP);

function fires(s: State, j: number) {
  if (j < 0 || j > s.stop) return false;
  for (const [a, b] of s.mute) if (j >= a && j <= b) return false;
  return true;
}

/** Cone excursion at pattern time c: every hit's draw-in and damped-spring snap, plus a slow breath. */
function coneAt(s: State, c: number) {
  let x = BREATH * Math.sin(2 * Math.PI * BREATH_HZ * c) * smooth((c - DROP) / 0.5);
  const last = firstStep(c);
  for (let j = Math.max(0, Math.floor((c - LOOKBACK - DROP) / STEP)); j <= last; j++) {
    const amp = PATTERN[j % PATTERN.length];
    if (!amp || !fires(s, j)) continue;
    const a = c - (DROP + j * STEP);
    const big = amp >= BIG;
    if (a < 0) {
      if (big) x -= amp * INHALE * smooth((a + ANT) / ANT);
      continue;
    }
    x += (amp * Math.exp(-DECAY * a) * Math.sin(RING_W * a)) / PEAK;
    if (big) x -= amp * INHALE * Math.exp(-a / LET_GO);
  }
  return x;
}

/** Nothing new fires (a hit already drawing in still plays out); everything rings out. */
function cut(s: State) {
  s.stop = Math.min(s.stop, firstStep(s.c));
}

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

const initState = (): State => ({
  c: 0,
  t0: 0,
  stop: Infinity,
  mute: [],
  releaseAt: Infinity,
  release: null,
  leaving: false,
  cone: 0,
  felt: new Float64Array(PUSH.length),
  u: 0,
  uv: 0,
  out: false,
  d: null,
  live: newStroke(),
  tr: newStroke(),
  ck: 1,
  g: 0,
  e: 0,
  m: 1,
  sink: false,
});

/** The piece's live stroke (or cap size) for the current hold. */
function live(s: State, d: PieceData) {
  if (d.role === "cap") {
    const x = s.cone;
    s.ck = (1 + JOLT * x) * (1 + CAP_PUNCH * Math.max(x, 0) - CAP_SUCK * Math.max(-x, 0));
    return;
  }
  const st = s.live;
  Object.assign(st, d.rest);
  if (d.role === "ring") {
    // the surround rides the jolt and stretches thin as the cone punches out, bunching up as it draws in
    const x = s.cone;
    st.a *= 1 + JOLT * x;
    st.b *= 1 + JOLT * x;
    st.w *= 1 - SURROUND * Math.max(-1, Math.min(1, x));
    return;
  }
  const x = s.felt[d.slot];
  st.off = TIP_PUSH * PUSH[d.slot] * x + DRIFT * Math.sin(2 * Math.PI * BREATH_HZ * s.c - 0.9 * d.slot) * smooth((s.c - DROP) / 0.5);
  st.bow = (1 - TIP_PUSH) * PUSH[d.slot] * x;
  st.w *= 1 + THICK * Math.max(x, 0) - THIN * Math.max(-x, 0);
  st.half += REACH * Math.max(x, 0);
}

/** The ring while it forms: at g = 0 a stroke along the logo L3's midline, at 1 the ring. */
function forming(d: StrokeData, g: number, out: Stroke) {
  const [px, pa, pb, ph] = d.proto;
  // it rounds out early, so the closing stroke reads as a circle, not an egg;
  // its back (the apex, on the left) moves steadily, so as it closes round the right it never bulges toward R2
  const round = 1 - (1 - g) * (1 - g);
  out.a = pa + (d.rest.a - pa) * round;
  out.b = pb + (d.rest.b - pb) * round;
  out.cx = px - pa + (d.rest.cx - d.rest.a - px + pa) * g + out.a;
  out.cy = d.rest.cy;
  out.mid = d.rest.mid;
  out.half = ph + (d.rest.half - ph) * smooth(g);
  out.w = d.rest.w;
  out.off = 0;
  out.bow = 0;
}

export const bass = defineMorph<State>({
  // The springs only time the morph for the engine (when it counts as arrived / home); the transit clock is the choreography.
  spring: { stiffness: 9.5 * 9.5, damping: 2 * 9.5 },
  leaveSpring: { stiffness: 12 * 12, damping: 2 * 12 },
  stagger: 0,
  // Minimum hold; beforeLeave then plays on to the next big hit.
  holdMs: 1600,

  init: initState,

  onEnter(s) {
    // Re-entered while morphing home: the groove picks up again from the next step (steps cut meanwhile stay silent).
    if (!s.leaving) return;
    s.leaving = false;
    settle(s);
    s.releaseAt = Infinity;
    const resume = firstStep(s.c) + 1;
    if (Number.isFinite(s.stop) && resume > s.stop + 1) s.mute.push([s.stop + 1, resume - 1]);
    s.stop = Infinity;
  },

  frame(s, t, dt, ctx) {
    s.c = t - s.t0;
    // ---- transit clock: real time, its pace eased through a turn-round and into either end ----
    const pace = Math.min(1, Math.max(0.25, (ctx.leaving ? s.u : 1 - s.u) / END_EASE));
    s.uv += ((ctx.leaving ? -pace / OUT_S : pace / IN_S) - s.uv) * (dt ? 1 - Math.exp(-dt / TURN_S) : 0);
    s.u += s.uv * dt;
    if (ctx.leaving) {
      let p = 0;
      for (let i = 0; i < 8; i++) p = Math.max(p, ctx.progress[i]);
      s.u = Math.min(s.u, HOME_LEAD * p);
    }
    // At either end both choreographies agree, so that is where the way-home one is latched on or off.
    if (s.u >= 1) {
      s.u = 1;
      s.uv = 0;
      s.out = true;
    } else if (s.u <= 0) {
      s.u = 0;
      s.uv = 0;
      s.out = false;
    }

    // ---- the groove ----
    s.cone = coneAt(s, s.c);
    for (let i = 0; i < s.felt.length; i++) s.felt[i] = coneAt(s, s.c - LAG * (i + 1));
    if (s.mute.length && s.mute[0][1] < (s.c - LOOKBACK - DROP) / STEP) s.mute.shift();
    if (s.c >= s.releaseAt) settle(s);
  },

  piece(s, f) {
    const d = pieceData(f.piece, f.logo);
    s.d = d;
    live(s, d);
    const u = s.u;

    if (d.role === "wave") {
      if (s.out) {
        s.g = smooth(outClock(u, OUT.waves));
        s.m = 1 + OUT_PART * hump(1 - u, OUT.part);
      } else {
        s.g = win(u, T.waves);
        s.m = 1 + PART * hump(u, T.part);
      }
      return;
    }

    if (d.role === "ring") {
      const q = s.out ? outClock(u, OUT.ring) : u;
      s.m = 1 - DRAW * hump(q, T.draw);
      s.e = win(q, T.form);
      const g = win(q, T.close);
      s.g = g;
      forming(d, g, s.tr);
      return;
    }

    const q = s.out ? outClock(u, OUT.cap) : u;
    s.m = 1 - DRAW * hump(q, T.draw);
    s.sink = q < T.bloom[0];
    if (s.sink) {
      s.g = win(q, T.sink);
    } else {
      // Arriving it punches past full size; leaving it just collapses.
      const g = win(q, T.bloom);
      s.g = s.m * Math.max(0.012, g + (s.out ? 0 : BLOOM_OVER) * Math.sin(Math.PI * g));
    }
  },

  point(s, _f, x, y, k, out) {
    const d = s.d;
    if (!d) return;
    if (d.role === "cap") {
      out[0] = CX + (x - CX) * s.ck;
      out[1] = CY + (y - CY) * s.ck;
      return;
    }
    strokePoint(s.live, d.s[k], d.ct[k], d.sn[k], out);
  },

  blend(s, _f, lx, ly, tx, ty, k, out) {
    const d = s.d;
    const u = s.u;
    if (!d || u >= 1 || u <= 0) {
      // Exactly the live shape once arrived, exactly the logo once home.
      out[0] = u <= 0 ? lx : tx;
      out[1] = u <= 0 ? ly : ty;
      return;
    }
    if (d.role === "wave") {
      // The arcs run along the logo's own crescents: they thin into place and pick up the live motion as the speaker forms.
      out[0] = CX + (lx - CX + (tx - lx) * s.g) * s.m;
      out[1] = CY + (ly - CY + (ty - ly) * s.g) * s.m;
      return;
    }
    if (d.role !== "cap") {
      // the ring: logo → a stroke along L3's curve, closing into the ring, the live hold coming in as it closes
      strokePoint(s.tr, d.s[k], d.ct[k], d.sn[k], scratch);
      const fx = scratch[0];
      const fy = scratch[1];
      strokePoint(d.rest, d.s[k], d.ct[k], d.sn[k], scratch);
      const x = lx + (fx - lx) * s.e + (tx - scratch[0]) * s.g;
      const y = ly + (fy - ly) * s.e + (ty - scratch[1]) * s.g;
      out[0] = CX + (x - CX) * s.m;
      out[1] = CY + (y - CY) * s.m;
      return;
    }
    if (s.sink) {
      // ")" shrinks into a point, sliding to the centre
      const sc = Math.max(0.012, 1 - s.g);
      out[0] = d.lx + (lx - d.lx) * sc + (CX - d.lx) * s.g;
      out[1] = d.ly + (ly - d.ly) * sc + (CY - d.ly) * s.g;
      return;
    }
    // the cap blooms about the centre
    out[0] = CX + (tx - CX) * s.g;
    out[1] = CY + (ty - CY) * s.g;
  },

  // Natural end: play on to the next big hit (its draw-in too) and start home on its punch.
  beforeLeave(s) {
    settle(s);
    let j = firstStep(s.c) + 1;
    while (PATTERN[j % PATTERN.length] < BIG) j++;
    s.stop = j;
    s.releaseAt = DROP + j * STEP + EXIT_AFTER;
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  onLeave(s) {
    s.leaving = true;
    s.releaseAt = Infinity;
    // Interrupted: the music stops where it is and rings out. (After a natural exit's last hit this changes nothing.)
    cut(s);
    settle(s);
  },

  // The speaker keeps playing for as long as it is on screen.
  busy: () => true,
});
