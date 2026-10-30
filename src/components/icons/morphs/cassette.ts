import type { MorphPiece } from "../logo-morph-data";
import { defineMorph } from "./types";

/**
 * Cassette: the logo's arcs fold into a flat line-icon tape (shapes:
 * scripts/icons/morphs/cassette.mjs).
 *
 * In: the innermost arcs drop into the head opening, the next pair curl
 * part way into reels inside the closing window, and the outer arcs close
 * round everything into the shell. Once the shell is shut, each reel's arc
 * closes into a ring, its teeth spring out, and the tape plays.
 *
 * Hold: the motor spins up and settles; both reels turn counter-clockwise
 * at tape speed with a little wow. Each kick gives the tape a small, quick
 * thump and a surge of speed, accented through a bar.
 *
 * Out: the reels run down, their teeth draw in and each ring opens back into
 * an arc, then everything opens into the logo, the way in played backwards.
 *
 * Travel is one progress q shared by every piece (no stagger), each ring
 * moving over its own window of it, so the rings stay nested both ways.
 * Each crescent first thins into the stroke laid along its midline
 * (`meta.proto`); a shell, window or head stroke then bends straight into
 * place, while a reel's arc curls into its ring. The engine draws the exact
 * logo at rest.
 */

// ---- transit ----------------------------------------------------------------------

/**
 * Each ring's window of q, listed outermost ring first. In, the head drops
 * first, the reels gather, and the shell closes round them.
 */
const WINDOW: readonly (readonly [number, number])[] = [
  [0.3, 0.86],
  [0.26, 0.84],
  [0.1, 0.62],
  [0, 0.5],
];
/** q at which the shell counts as shut and the tape starts. */
const SHUT = 0.84;
/** Share of a piece's window spent thinning its crescent into a stroke. */
const THIN = 0.3;
/** How far each reel's arc curls toward its ring before the tape starts. */
const GATHER = 0.75;
/** The head keeps low: it drops toward the bottom edge ahead of sliding into place (0 = a straight path). */
const DROP = 0.8;
/** Going home, the reels fold away over this top share of the spring's travel (see `piece`). */
const FOLD_Q = 0.5;
/**
 * Going home, the windows play on q^(1 + LEAD): the spring leaves the tape
 * slowly, so this starts the shell opening as the reels finish folding.
 */
const LEAD = 1;

// ---- motion -----------------------------------------------------------------------

/** How fast the reels turn while playing (degrees a second). */
const SPIN = 290;
/** Wow: a slow, slight drift in the tape speed. */
const WOW = { amp: 0.06, hz: 0.45 };
/** Beat: 120 bpm, accented through a bar of four. */
const BEAT = { period: 0.5, bar: [1, 0.45, 0.75, 0.45] };
/** What each kick does, on a quick pulse peaking `at` seconds after it: the tape thumps (× its size), then surges (× its speed). */
const HIT = {
  thump: { size: 0.025, at: 0.045 },
  surge: { size: 0.35, at: 0.07 },
};
/** The motor: taking the tape up to speed, running down at the end, and stopping short when interrupted. */
const MOTOR = { stiffness: 80, damping: 13 };
const RUN_DOWN = { stiffness: 30, damping: 11 };
const HALT = { stiffness: 140, damping: 24 };
/** Closing each arc into its ring (just short of overshoot, so the ring snaps shut without wobbling open), and opening it again. */
const WIND = { stiffness: 260, damping: 30 };
const FOLD = { stiffness: 260, damping: 28 };
/** The teeth spring out once the ring is this far closed, overshooting a touch. */
const TEETH_FROM = 0.6;
const TEETH = { stiffness: 420, damping: 30 };
/** Opening, a ring waits until its teeth are drawn in this far, so it never opens with teeth out. */
const TEETH_IN = 0.25;
/** Running down, the reels open up once the motor is below this share of full speed. */
const FOLD_BELOW = 0.35;
/** A natural exit lets the shell open once both reels are opened back this far. */
const FOLDED = 0.3;
/** A ring this closed looks whole: its turn can jump a tooth's worth unseen. */
const WHOLE = 0.995;

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;

// ---- small parts ----------------------------------------------------------------------

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Smoothstep of q over the window [a, b]. */
const over = (q: number, a: number, b: number) => {
  const x = clamp01((q - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/**
 * The beat at t seconds for a hit peaking `at` seconds after each kick: each
 * kick's pulse swells from 0 (flat, so it never snaps), peaks at the kick's
 * accent and dies away, the last kick's tail running on under the next.
 */
function hit(t: number, at: number) {
  const n = Math.floor(t / BEAT.period);
  let sum = 0;
  for (let j = Math.max(0, n - 1); j <= n; j++) {
    const a = (t - j * BEAT.period) / at;
    sum += BEAT.bar[j % BEAT.bar.length] * a * a * Math.exp(2 - 2 * a);
  }
  return sum;
}

interface SpringConfig {
  stiffness: number;
  damping: number;
}

/** A damped spring (unit mass) stepped by the frame clock, so retargeting it mid-flight keeps its velocity. */
interface Spring extends SpringConfig {
  x: number;
  v: number;
  to: number;
}
const spring = (): Spring => ({ x: 0, v: 0, to: 0, stiffness: 1, damping: 1 });
function aim(sp: Spring, to: number, cfg: SpringConfig) {
  sp.to = to;
  sp.stiffness = cfg.stiffness;
  sp.damping = cfg.damping;
}
const resting = (sp: Spring) => sp.x === sp.to && sp.v === 0;
/** Advance a spring dt seconds (semi-implicit Euler in small steps), snapping onto its target once it is there. */
function stepSpring(sp: Spring, dt: number) {
  if (resting(sp)) return;
  const n = Math.max(1, Math.ceil(dt * 480));
  const h = dt / n;
  for (let j = 0; j < n; j++) {
    sp.v += (-sp.stiffness * (sp.x - sp.to) - sp.damping * sp.v) * h;
    sp.x += sp.v * h;
  }
  if (Math.abs(sp.x - sp.to) < 1e-4 && Math.abs(sp.v) < 1e-3) {
    sp.x = sp.to;
    sp.v = 0;
  }
}

// ---- per-piece data ----------------------------------------------------------------------

/** A circular sweep: centre, radius, start angle and signed sweep (degrees, clockwise on screen). */
interface Sweep {
  ox: number;
  oy: number;
  r: number;
  a: number;
  span: number;
}

/** A piece's travel data from its meta, as typed arrays matching `pts` point for point. */
interface Travel {
  reel: boolean;
  /** Where each point starts (on the logo crescent), and the stroke laid along the crescent's midline. */
  from: Float64Array;
  proto: Float64Array;
  /** Reels: each point's place round the ring (0..1), its edge (+1 outer), and its tooth's offset off the plain edge ([out, along]). */
  s: Float64Array;
  side: Int8Array;
  tooth: Float64Array;
  /** Reels: the crescent's midline as an arc, and the ring (centred on the piece's origin) it curls into. */
  arc: Sweep;
  ring: Sweep;
  /** Reels: half the stroke weight, and the turn (degrees) from one tooth to the next. */
  h: number;
  step: number;
}

const NONE = new Float64Array(0);
const NO_SWEEP: Sweep = { ox: 0, oy: 0, r: 0, a: 0, span: 0 };

function list(piece: MorphPiece, key: string, length: number) {
  const v = piece.meta?.[key];
  if (typeof v !== "object" || v.length !== length) throw new Error(`cassette: piece meta is missing "${key}" — run npm run icons`);
  return v;
}

const travels = new WeakMap<MorphPiece, Travel>();
/** The piece's travel (see scripts/icons/morphs/cassette.mjs), checked once in development. */
function travelOf(piece: MorphPiece, logo: readonly number[]) {
  let tr = travels.get(piece);
  if (tr) return tr;
  const reel = piece.meta?.kind === "reel";
  const n = piece.pts.length;
  const arc = reel ? list(piece, "arc", 5) : null;
  const ring = reel ? list(piece, "ring", 5) : null;
  tr = {
    reel,
    from: Float64Array.from(list(piece, "from", n)),
    proto: Float64Array.from(list(piece, "proto", n)),
    s: reel ? Float64Array.from(list(piece, "s", n / 2)) : NONE,
    side: Int8Array.from(reel ? list(piece, "side", n / 2) : []),
    tooth: reel ? Float64Array.from(list(piece, "tooth", n)) : NONE,
    arc: arc ? { ox: arc[0], oy: arc[1], r: arc[2], a: arc[3], span: arc[4] } : NO_SWEEP,
    ring: ring ? { ox: piece.origin[0], oy: piece.origin[1], r: ring[0], a: ring[1], span: ring[2] } : NO_SWEEP,
    h: ring ? ring[3] : 0,
    step: ring ? 360 / ring[4] : 0,
  };
  travels.set(piece, tr);
  if (process.env.NODE_ENV !== "production") {
    checkOrder(tr.from, logo);
    if (reel) checkReel(tr, piece);
  }
  return tr;
}

/**
 * Development guard: the build orders each piece's points so `from` point k
 * lines up with the logo's point k, running the same way round, at the
 * cyclic shift of least travel. The builder aligns by `from` (`alignBy`), so
 * on that input it keeps the order and the meta lists match `pts` by index.
 * If `from` runs the other way round or another shift fits better, the
 * builder will have reordered the points.
 */
function checkOrder(p: Float64Array, logo: readonly number[]) {
  const n = p.length >> 1;
  const area = (a: ArrayLike<number>) => {
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      sum += a[2 * k] * a[2 * j + 1] - a[2 * j] * a[2 * k + 1];
    }
    return sum;
  };
  const fail = () =>
    console.error("cassette: a piece's points no longer line up with its meta — check logoOrder in scripts/icons/morphs/strokes.mjs against the builder's alignment");
  if (Math.sign(area(p)) !== Math.sign(area(logo))) return fail();
  const cost = (shift: number) => {
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const j = (k + shift) % n;
      sum += (p[2 * j] - logo[2 * k]) ** 2 + (p[2 * j + 1] - logo[2 * k + 1]) ** 2;
    }
    return sum;
  };
  const own = cost(0);
  for (let shift = 1; shift < n; shift++) if (cost(shift) < own) return fail();
}

/** Reel point k on the ring, wholly closed, teeth out and unturned: the formula `blend` uses, at rest. */
function ringPoint(tr: Travel, k: number, out: [number, number]) {
  const phi = (tr.ring.a + tr.s[k] * tr.ring.span) * D2R;
  const c = Math.cos(phi);
  const sn = Math.sin(phi);
  const r = tr.ring.r + tr.side[k] * tr.h + tr.tooth[2 * k];
  out[0] = tr.ring.ox + r * c - tr.tooth[2 * k + 1] * sn;
  out[1] = tr.ring.oy + r * sn + tr.tooth[2 * k + 1] * c;
}

/** Development guard: the reel rebuilt at rest must land on the built outline. */
function checkReel(tr: Travel, piece: MorphPiece) {
  const p: [number, number] = [0, 0];
  for (let k = 0; k < tr.s.length; k++) {
    ringPoint(tr, k, p);
    if (Math.abs(p[0] - piece.pts[2 * k]) > 0.15 || Math.abs(p[1] - piece.pts[2 * k + 1]) > 0.15) {
      console.error(`cassette: reel point ${k} rebuilds off its outline — keep the runtime's reel in step with scripts/icons/morphs/cassette.mjs`);
      return;
    }
  }
}

// ---- state --------------------------------------------------------------------------------

type Phase = "load" | "play" | "stop";

interface Reel {
  /** How far it has turned (degrees, counter-clockwise on screen), kept within a tooth's turn once the ring is whole. */
  x: number;
  /** Ring closed (1) or a gathered arc (0). */
  curl: Spring;
  /** Teeth out (1) or drawn in (0), and the turn from one tooth to the next (degrees; 0 until its piece is seen). */
  teeth: Spring;
  step: number;
  /** Opening back up for the exit. */
  folding: boolean;
}

interface State {
  phase: Phase;
  reels: [Reel, Reel];
  /** The motor: 0 stopped … 1 at speed. */
  motor: Spring;
  /** Resolves a natural exit once the reels have opened back. */
  release: (() => void) | null;
  leaving: boolean;
  /** The tape's centre, which it thumps about. */
  cx: number;
  cy: number;
  /** This frame's thump: the tape's size (none until the reels are closed). */
  thump: number;
  // per-piece scratch for blend()
  tr: Travel;
  /** Travel progress, the head's (lower) path's for y, and how far the crescent has thinned into its stroke. */
  e: number;
  ey: number;
  thin: number;
  /** Reel: the sweep now (curling from the crescent's arc to the ring), its turn (degrees), and its teeth's growth. */
  ox: number;
  oy: number;
  r: number;
  a: number;
  span: number;
  turn: number;
  grow: number;
}

const newReel = (): Reel => ({ x: 0, curl: spring(), teeth: spring(), step: 0, folding: false });

/** Start playing: close the reels and run the motor. */
function play(s: State) {
  s.phase = "play";
  for (const r of s.reels) {
    r.folding = false;
    aim(r.curl, 1, WIND);
  }
  aim(s.motor, 1, MOTOR);
}

/** Open a reel back into its arc: its teeth draw in, then the ring opens (see `frame`). */
function fold(r: Reel) {
  r.folding = true;
  aim(r.teeth, 0, TEETH);
}

function release(s: State) {
  const done = s.release;
  s.release = null;
  done?.();
}

// ---- behaviour ------------------------------------------------------------------------------

export const cassette = defineMorph<State>({
  spring: { stiffness: 90, damping: 18 },
  // every ring moves together; the windows above stagger them so they stay nested
  stagger: 0,
  holdMs: 2400,

  init: () => ({
    phase: "load",
    reels: [newReel(), newReel()],
    motor: spring(),
    release: null,
    leaving: false,
    cx: 0,
    cy: 0,
    thump: 1,
    tr: { reel: false, from: NONE, proto: NONE, s: NONE, side: new Int8Array(0), tooth: NONE, arc: NO_SWEEP, ring: NO_SWEEP, h: 0, step: 0 },
    e: 0,
    ey: 0,
    thin: 0,
    ox: 0,
    oy: 0,
    r: 0,
    a: 0,
    span: 0,
    turn: 0,
    grow: 0,
  }),

  // Re-entered while folding home: play on from wherever things are (the springs keep their momentum).
  onEnter(s) {
    if (!s.leaving) return;
    s.leaving = false;
    release(s);
    s.phase = "load";
  },

  frame(s, t, dt) {
    const live = clamp01(Math.min(s.reels[0].curl.x, s.reels[1].curl.x));
    s.thump = 1 + HIT.thump.size * live * hit(t, HIT.thump.at);
    stepSpring(s.motor, dt);
    const speed = SPIN * Math.max(0, s.motor.x) * (1 + WOW.amp * Math.sin(TAU * WOW.hz * t) + HIT.surge.size * live * hit(t, HIT.surge.at));

    for (const r of s.reels) {
      stepSpring(r.curl, dt);
      if (!r.folding && r.teeth.to === 0 && r.curl.x >= TEETH_FROM) aim(r.teeth, 1, TEETH);
      if (r.folding && r.curl.to !== 0 && r.teeth.x <= TEETH_IN) aim(r.curl, 0, FOLD);
      stepSpring(r.teeth, dt);
      r.x += speed * dt;
      // a whole ring looks the same a tooth's turn on, so the turn stays small and opening it never unwinds far
      if (r.step && r.curl.x >= WHOLE) r.x = ((((r.x + r.step / 2) % r.step) + r.step) % r.step) - r.step / 2;
      // running down: open up as the reels slow, so the slow-down flows straight into the arcs
      if (s.phase === "stop" && !r.folding && s.motor.x < FOLD_BELOW) fold(r);
    }
    if (s.release && s.reels.every((r) => r.folding && r.curl.x <= FOLDED)) release(s);
  },

  piece(s, f) {
    const tr = travelOf(f.piece, f.logo);
    s.tr = tr;
    s.leaving = f.leaving;
    const q = f.amt ** (1 + LEAD * f.leave);
    const [a, b] = WINDOW[f.i >> 1];
    s.e = over(q, a, b);
    s.thin = over(q, a, a + THIN * (b - a));

    if (!tr.reel) {
      if (f.i === 0) {
        [s.cx, s.cy] = f.piece.origin;
        if (s.phase === "load" && !f.leaving && q >= SHUT) play(s);
      }
      s.ey = f.i >= 6 ? s.e + DROP * s.e * (1 - s.e) : s.e;
      return;
    }

    const r = s.reels[f.i === 4 ? 0 : 1];
    r.step = tr.step;
    // Going home, whatever the reels still have out folds away over the top of the spring's travel, so even
    // cut short they open while the shell begins to, rather than in a frame or two.
    const gate = 1 - f.leave * (1 - over(f.amt, FOLD_Q, 1));
    const curl = clamp01(r.curl.x) * gate;
    // the arc curls part way inside the closing shell, then closes into its ring once the tape starts
    const c = s.e * (GATHER + (1 - GATHER) * curl);
    s.e = c;
    const { arc, ring } = tr;
    s.ox = arc.ox + (ring.ox - arc.ox) * c;
    s.oy = arc.oy + (ring.oy - arc.oy) * c;
    // curvature eases, not radius, so the arc tightens as it curls and never swells past the ring
    s.r = 1 / (1 / arc.r + (1 / ring.r - 1 / arc.r) * c);
    s.a = arc.a + (ring.a - arc.a) * c;
    s.span = arc.span + (ring.span - arc.span) * c;
    // counter-clockwise on screen; as the ring opens its turn eases out, so the arc's tips end up where they began
    s.turn = -r.x * Math.min(1, curl / WHOLE);
    s.grow = Math.max(0, r.teeth.x) * gate;
  },

  blend(s, _f, _lx, _ly, tx, ty, k, out) {
    const tr = s.tr;
    const fx = tr.from[2 * k];
    const fy = tr.from[2 * k + 1];
    const px = tr.proto[2 * k];
    const py = tr.proto[2 * k + 1];
    // thin the crescent into its stroke along the midline where it stands...
    const thinX = fx + (px - fx) * s.thin;
    const thinY = fy + (py - fy) * s.thin;
    let x: number;
    let y: number;
    if (!tr.reel) {
      // ...and bend that into place
      x = thinX + (tx - thinX) * s.e;
      y = thinY + (ty - thinY) * s.ey;
    } else {
      // ...and curl it: the point on the sweep now, plus what the midline's own shape adds to the arc through
      // it, which fades out as it curls (so it is the stroke exactly at the start and the ring at the end)
      const side = tr.side[k] * tr.h;
      const s0 = (tr.arc.a + tr.s[k] * tr.arc.span) * D2R;
      const ar = tr.arc.r + side;
      const fade = 1 - s.e;
      const phi = (s.a + tr.s[k] * s.span + s.turn) * D2R;
      const c = Math.cos(phi);
      const sn = Math.sin(phi);
      const r = s.r + side + s.grow * tr.tooth[2 * k];
      const along = s.grow * tr.tooth[2 * k + 1];
      x = s.ox + r * c - along * sn + (px - tr.arc.ox - ar * Math.cos(s0)) * fade + thinX - px;
      y = s.oy + r * sn + along * c + (py - tr.arc.oy - ar * Math.sin(s0)) * fade + thinY - py;
    }
    // the whole tape thumps on the kick
    out[0] = s.cx + (x - s.cx) * s.thump;
    out[1] = s.cy + (y - s.cy) * s.thump;
  },

  // Natural end: run the motor down, opening each reel as it slows; the shell opens once both have.
  beforeLeave(s) {
    return new Promise<void>((resolve) => {
      s.release = resolve;
      if (s.phase === "play") aim(s.motor, 0, RUN_DOWN);
      s.phase = "stop";
    });
  },

  // Interrupted (or the natural exit going on): stop short and open up while the shapes fold home.
  onLeave(s) {
    if (s.phase === "play") aim(s.motor, 0, HALT);
    s.phase = "stop";
    release(s);
    for (const r of s.reels) if (!r.folding) fold(r);
  },

  busy: (s) => s.phase === "play" || !resting(s.motor) || s.reels.some((r) => !resting(r.curl) || !resting(r.teeth)),
});
