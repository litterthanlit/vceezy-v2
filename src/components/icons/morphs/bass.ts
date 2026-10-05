import type { MorphPiece } from "../logo-morph-data";
import { bead, dotPose, dotRow, meltOf, need, placeDot, type DotPose, type DotRow } from "./dots";
import { CENTER } from "./fx";
import { defineMorph } from "./types";

const [CX, CY] = CENTER;

// ---- groove ------------------------------------------------------------------------
// Times are seconds on the pattern clock (0 = the morph started). Every hit
// is an analytic response of that clock, so the motion is fast but can't jitter.

const STEP = 0.26; // eighths at ~115 bpm
/** Hit strengths per eighth over one bar: BOOM . . ba BOOM . . ta */
const PATTERN = [1, 0, 0, 0.55, 0.9, 0, 0, 0.3];
/** The kicks fall every this many steps (beats 1 and 3). */
const KICKS = 4;
/** First downbeat: as the drop bursts into the line. */
const DROP = 0.13;
/** Hits older than this have rung out. */
const LOOKBACK = 1.2;

/** A hit as a point of air feels it, `a` s after the pressure reaches it: up in ~45 ms, then a smooth release. */
const ATTACK = 0.012;
const RELEASE = 0.28;
const ENV_PEAK = (() => {
  const r = ATTACK / RELEASE;
  const x = r / (2 + r); // the envelope peaks where e^(−a/ATTACK) = x
  return (1 - x) ** 2 * x ** r;
})();
const env = (a: number) => (a <= 0 ? 0 : ((1 - Math.exp(-a / ATTACK)) ** 2 * Math.exp(-a / RELEASE)) / ENV_PEAK);

// ---- pressure ----------------------------------------------------------------------
// Each hit sends a pressure front out from the centre along the line. As it
// passes, the air there (the beads) is shoved outward and swells — a pump that
// runs from the middle to the ends — and bunches up at the front.
// It reaches the dashes, which are pushed and squeezed, then the walls, which
// give a little and settle.

/** How fast the front travels (logo units / s): ~120 ms to the dashes, ~180 ms to the walls. */
const SPEED = 3000;
/** Outward shove at full pressure (logo units); air at the very centre can't move, so it builds over SHOVE_D. */
const SHOVE = 16;
const SHOVE_D = 90;
/** Bead swell at full pressure (× its size): PUMP at the centre, easing to PUMP_EDGE of that LINE_D out (the dashes)... */
const PUMP = 0.42;
const PUMP_EDGE = 0.55;
const LINE_D = 350;
/** ...plus this much per unit of compression, where the beads bunch up. */
const BUNCH = 1.2;
/** Dashes at full pressure: shortened by this share of their reach, swelled by DASH_PUMP. */
const DASH_SQUEEZE = 0.4;
const DASH_PUMP = 0.2;
/** Where the walls (the logo's outer crescents) take the hit, and how far they give (logo units). */
const WALL_D = 535;
const WALL_PUSH = 10;

// ---- transit ------------------------------------------------------------------------
// Logo → bass: the inner rings contract into a single drop at the centre, the
// innermost first so they stay nested; the first kick bursts it out into the
// line. Bass → logo replays it backwards: the beads converge into the drop and
// the rings ripple back out of it, the outermost leading. All as windows of
// the morph progress q; the walls never move but for the music.

/** Ring contraction, as a window of q for the innermost ring; each ring further out starts GATHER_LAG[0] and ends GATHER_LAG[1] later. */
const GATHER = [0, 0.42] as const;
const GATHER_LAG = [0.04, 0.03] as const;
/** The contracted ring hands over to the drop over this window (same lag per ring). */
const DROP_IN = [0.28, 0.44] as const;
const DROP_LAG = 0.04;
/** The drop bursts into the line over this window. */
const BURST = [0.5, 1] as const;
/** A natural exit starts home this long before a kick, so the rings ripple out of the drop on it. */
const EXIT_LEAD = 0.15;

const smooth = (p: number, a: number, b: number) => {
  const u = p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a);
  return u * u * (3 - 2 * u);
};

// ---- pieces ----------------------------------------------------------------------------

interface Line {
  role: "line";
  row: DotRow;
  /** Dash reach (0 for beads). */
  w: number;
  /** 0 = innermost ring (L3/R3) … 2 = L1/R1. */
  ring: number;
}
type Data = { role: "wall"; side: number } | Line;

const cache = new WeakMap<MorphPiece, Data>();

function dataOf(piece: MorphPiece, i: number): Data {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  if (m?.role === "wall") d = { role: "wall", side: need(m, "side", "bass") };
  else d = { role: "line", row: dotRow(piece, "bass"), w: m?.role === "dash" ? need(m, "w", "bass") : 0, ring: 3 - (i >> 1) };
  cache.set(piece, d);
  return d;
}

interface State {
  /** Pattern clock (s since the morph started). */
  c: number;
  leaving: boolean;
  /** Last step allowed to fire, and step ranges silenced while heading home before a re-entry. */
  stop: number;
  mute: [number, number][];
  release: (() => void) | null;
  releaseAt: number;
  /** How strong the goo melt is this frame (0..1). */
  melt: number;
  // per piece, set in piece() for point() / blend()
  d: Data | null;
  pose: DotPose;
  /** Walls: how far out this one is pushed. */
  push: number;
  /** Line: the ring's scale about the centre, and its hand-over to the line. */
  k: number;
  b: number;
}

const stepAt = (c: number) => Math.floor((c - DROP) / STEP);

function fires(s: State, j: number) {
  if (j > s.stop) return false;
  for (const [a, b] of s.mute) if (j >= a && j <= b) return false;
  return true;
}

/** Sum of every hit as felt `lag` s after it fires. */
function felt(s: State, lag: number) {
  const c = s.c - lag;
  let v = 0;
  for (let j = Math.max(0, stepAt(c - LOOKBACK)); j <= stepAt(c); j++) {
    const amp = PATTERN[j % PATTERN.length];
    if (amp && fires(s, j)) v += amp * env(c - (DROP + j * STEP));
  }
  return v;
}

/** How far the air at distance d from the centre is shoved outward. */
const shove = (s: State, d: number) => SHOVE * (1 - Math.exp(-d / SHOVE_D)) * felt(s, d / SPEED);

/** Pose a line piece's dots: the music faded in by `gate`, and the burst (`spread` 0 = all in the drop). */
function poseLine(s: State, d: Line, gate: number, spread: number) {
  const { row, w } = d;
  const pose = s.pose;
  for (let j = 0; j < row.x.length; j++) {
    const u = row.x[j] - CX;
    const dist = Math.abs(u);
    const f = felt(s, dist / SPEED);
    // compression: how much further the air just inside is shoved than the air just outside
    const bunch = Math.max(0, (shove(s, Math.max(dist - 4, 0)) - shove(s, dist + 4)) / 8);
    const swell = w ? DASH_PUMP * f : PUMP * f * (1 - (1 - PUMP_EDGE) * Math.min(dist / LINE_D, 1)) + BUNCH * bunch;
    pose.x[j] = CX + (u + Math.sign(u) * shove(s, dist) * gate) * spread;
    pose.w[j] = w * (1 - DASH_SQUEEZE * Math.min(f, 1) * gate) * spread;
    pose.s[j] = (1 + swell * gate) * bead(s.melt, 0);
  }
}

/**
 * Bass. The logo's own outer crescents stand as walls round a line of beads
 * capped by two dashes — ( - •••• - ) — and the line carries a ~115 bpm sub
 * groove the way air carries a bass note: each kick sends a pressure front
 * out from the centre that swells and shoves the beads as it passes (a pump
 * running from the middle to the ends), squeezes the dashes, and lands on the
 * walls, which give a measured push and settle. Hits rise in ~45 ms and
 * release smoothly; between them the line rests.
 *
 * In, the inner rings contract into one drop at the centre and the first kick
 * bursts it out into the line. Out, a natural exit plays on to the next kick,
 * the beads converge into the drop and the rings ripple back out of it on
 * that kick. Interrupted, the music stops where it is and rings out while
 * everything heads home.
 */
export const bass = defineMorph<State>({
  spring: { stiffness: 150, damping: 22 },
  // the contracting rings melt into one drop, which bursts into crisp beads
  fx: { goo: 0.7 },
  // every ring moves together; the transit windows above stagger them so they stay nested
  stagger: 0,
  // Minimum hold; beforeLeave then plays on to the next kick, so the exit lands on the beat.
  holdMs: 1600,

  init: () => ({
    c: 0,
    leaving: false,
    stop: Infinity,
    mute: [],
    release: null,
    releaseAt: Infinity,
    melt: 0,
    d: null,
    pose: dotPose(4),
    push: 0,
    k: 1,
    b: 0,
  }),

  onEnter(s) {
    // Re-entered while heading home (state kept): what still rings plays on, and the groove picks up from the next step.
    if (!s.leaving) return;
    s.leaving = false;
    const resume = stepAt(s.c) + 1;
    if (resume > s.stop + 1) s.mute.push([s.stop + 1, resume - 1]);
    s.stop = Infinity;
  },

  frame(s, t, _dt, ctx) {
    s.c = t;
    s.melt = meltOf(ctx.progress);
    if (s.mute.length && s.mute[0][1] < stepAt(s.c - LOOKBACK)) s.mute.shift();
    if (s.release && s.c >= s.releaseAt) {
      s.release();
      s.release = null;
    }
  },

  piece(s, f) {
    const d = (s.d = dataOf(f.piece, f.i));
    const q = f.amt;
    // the music only plays once a piece has (nearly) landed
    const gate = smooth(q, 0.6, 1);
    if (d.role === "wall") {
      s.push = d.side * WALL_PUSH * felt(s, WALL_D / SPEED) * gate;
      return;
    }
    s.k = 1 - smooth(q, GATHER[0] + GATHER_LAG[0] * d.ring, GATHER[1] + GATHER_LAG[1] * d.ring);
    s.b = smooth(q, DROP_IN[0] + DROP_LAG * d.ring, DROP_IN[1] + DROP_LAG * d.ring);
    poseLine(s, d, gate, smooth(q, BURST[0], BURST[1]));
  },

  point(s, _f, x, y, k, out) {
    const d = s.d;
    if (!d) return;
    if (d.role === "wall") {
      out[0] = x + s.push;
      out[1] = y;
      return;
    }
    placeDot(d.row, s.pose, k, y, out);
  },

  blend(s, f, lx, ly, tx, ty, _k, out) {
    if (s.d?.role !== "line") {
      out[0] = lx + (tx - lx) * f.amt;
      out[1] = ly + (ty - ly) * f.amt;
      return;
    }
    // the ring, contracted about the centre, handing over to the (bursting) line
    const gx = CX + (lx - CX) * s.k;
    const gy = CY + (ly - CY) * s.k;
    out[0] = gx + (tx - gx) * s.b;
    out[1] = gy + (ty - gy) * s.b;
  },

  // Natural end: play on to the next kick there is still time to lead into, and let the rings ripple out on it.
  beforeLeave(s) {
    const end = Math.max(KICKS, Math.ceil((s.c + EXIT_LEAD - DROP) / STEP / KICKS) * KICKS);
    s.stop = end - 1;
    s.releaseAt = DROP + end * STEP - EXIT_LEAD;
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  // Interrupted (or on the way out of a natural end): nothing new fires; what is playing rings out.
  onLeave(s) {
    s.leaving = true;
    s.stop = Math.min(s.stop, stepAt(s.c));
    s.release?.();
    s.release = null;
  },
});
