import type { MorphPiece } from "../logo-morph-data";
import { defineMorph } from "./types";

/**
 * Cassette: the logo's arcs fold into a tape seen from up and to the left,
 * as the user sketched it (shapes: scripts/icons/morphs/cassette.mjs).
 *
 * In: the innermost arcs drop into the head bridge, the next pair gathers
 * inside while the outer arcs close round them into the case. The case
 * shuts and pops into 3D (the back face slides up and to the left, the
 * bridge's top face lifts, its holes and slits open); each gathered arc
 * closes onto its reel, a twin flips out of it like a page turning to stand
 * opposite, "( )", and the hub springs out between them.
 *
 * Hold: the tape plays. The motor spins up past speed and settles; each
 * hub's teeth turn at tape speed over its own pack, so the full reel turns
 * slowly and the empty one fast, with a little wow. Tape winds across: the
 * left pack's crescents close in as the right one's open out, trading sizes
 * over the hold. Each kick runs through the tape, accented through a bar:
 * the case thumps, then its depth pumps and the tape surges, then the packs
 * swell like the logo's arcs.
 *
 * Out: the reels run down, each twin folds back into its crescent
 * as the hub shrinks away, the box flattens, and everything opens into the
 * logo, the way in played backwards: the case opens first, the crescents
 * spread out of it, and the bridge rises last into the space they leave.
 *
 * Travel is one progress q shared by every piece (no stagger), each ring
 * moving over its own window of it, so the rings stay nested both ways. Box
 * and bridge strokes start as their crescent (`meta.from`), thin into the
 * stroke laid along its midline (`meta.proto`) and bend into the flat pose;
 * a reel's crescent closes straight into its own crescent. The engine draws
 * the exact logo at rest.
 */

// ---- transit ----------------------------------------------------------------------

/**
 * Each ring's window of q, listed outermost ring first. In, the bridge drops
 * first, the reels' crescents gather, and the case closes round them.
 */
const WINDOW: readonly (readonly [number, number])[] = [
  [0.3, 0.86],
  [0.26, 0.84],
  [0.1, 0.62],
  [0, 0.5],
];
/** q at which the case counts as shut: it pops into 3D and the tape starts. */
const SHUT = 0.84;
/** Share of a box or bridge piece's window spent thinning its crescent into a stroke. */
const THIN = 0.3;
/** Where each reel's crescent waits, gathered, until the tape starts: this share of its way to the reel. */
const GATHER = 0.55;
/** The bridge keeps low: it drops toward the bottom edge ahead of sliding into place (0 = a straight path). */
const DROP = 0.8;
/** Going home, the tape folds away over this top share of the spring's travel (see `piece`). */
const FOLD_Q = 0.5;
/**
 * Going home, the windows play on q^(1 + LEAD): the spring leaves the tape
 * slowly, so this starts the case opening as the reels finish folding.
 */
const LEAD = 1;

// ---- motion -----------------------------------------------------------------------

/** Tape speed while playing (logo units a second): a hub turns tape / radius radians a second. */
const TAPE = 480;
/** Wow: a slow, slight drift in the tape speed. */
const WOW = { amp: 0.06, hz: 0.45 };
/** Beat: 120 bpm, accented through a bar of four. */
const BEAT = { period: 0.5, bar: [1, 0.45, 0.75, 0.45] };
/**
 * What each kick does, each on the same smooth pulse peaking `at` seconds
 * after it, so the hit runs through the tape instead of landing everywhere
 * at once: the whole tape thumps (× its size), then its depth pumps (× the
 * full depth) and the tape surges (× its speed), then the packs swell (×
 * their size).
 */
const HIT = {
  thump: { size: 0.03, at: 0.05 },
  pump: { size: 0.3, at: 0.08 },
  surge: { size: 0.3, at: 0.08 },
  swell: { size: 0.12, at: 0.11 },
};
/**
 * The packs' outer radius: the left reel starts nearly full and the right
 * nearly empty (`start`: share of the tape on the right reel), and tape
 * crosses at `rate` of the whole a second at full speed.
 */
const PACKS = { full: 86, empty: 50, start: 0.12, rate: 0.3 };
/** The motor: taking the tape up to speed, running down at the end, and stopping short when interrupted. */
const MOTOR = { stiffness: 60, damping: 8 };
const RUN_DOWN = { stiffness: 30, damping: 11 };
const HALT = { stiffness: 140, damping: 24 };
/**
 * Winding onto the reels, popping into 3D, and folding back. The wind and the
 * pop overshoot, so each twin flings a little past its place and the depth
 * springs out a touch too far, then settles.
 */
const WIND = { stiffness: 240, damping: 19 };
const POP = { stiffness: 300, damping: 15 };
const FOLD = { stiffness: 260, damping: 26 };
/** The bridge's top face, holes and slits open this long (s) after the box pops. */
const SLAB_DELAY = 0.08;
/** The hub starts to spring out once its reel is this far wound, and is full size when it is wound. */
const HUB_FROM = 0.35;
/** Running down, the reels fold up once the motor is below this share of full speed. */
const FOLD_BELOW = 0.35;
/** A natural exit lets the case open once both reels are folded back this far. */
const FOLDED = 0.3;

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

type Kind = "box" | "bridge" | "reel";

/** A piece's travel data from its meta, as typed arrays matching `pts` point for point. */
interface Travel {
  kind: Kind;
  /** Where each point starts: on the logo crescent. */
  from: Float64Array;
  /**
   * Box and bridge: the stroke laid along the crescent's midline; the flat
   * pose the morph travels to and from; each point's share of the depth, and
   * the depth itself (logo units, [x, y]).
   */
  proto: Float64Array;
  base: Float64Array;
  k: Float64Array;
  dx: number;
  dy: number;
  /** Reels: which part each point is in (0 crescent A, 1 crescent B, 2 the hub's ring, 3 its teeth), and where it sits about the hub (B as its twin on A). */
  part: Uint8Array;
  loc: Float64Array;
  /** Reels: the crescents' outer radius in `loc`; the turn (degrees) from one tooth to the next, and where the seam to the teeth lands. */
  R: number;
  tooth: number;
  seam: number;
}

const NONE = new Float64Array(0);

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
  const kind = piece.meta?.kind as Kind;
  const reel = kind === "reel";
  const n = piece.pts.length;
  const depth = reel ? [0, 0] : list(piece, "depth", 2);
  tr = {
    kind,
    from: Float64Array.from(list(piece, "from", n)),
    proto: reel ? NONE : Float64Array.from(list(piece, "proto", n)),
    base: reel ? NONE : Float64Array.from(list(piece, "base", n)),
    k: reel ? NONE : Float64Array.from(list(piece, "k", n / 2)),
    dx: depth[0],
    dy: depth[1],
    part: Uint8Array.from(reel ? list(piece, "part", n / 2) : []),
    loc: reel ? Float64Array.from(list(piece, "loc", n)) : NONE,
    R: reel ? (piece.meta?.R as number) : 0,
    tooth: reel ? (piece.meta?.tooth as number) : 0,
    seam: reel ? (piece.meta?.seam as number) : 0,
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

/** Development guard: the reel rebuilt at rest (crescent B flipped across the hub, full hub) must land on the built outline. */
function checkReel(tr: Travel, piece: MorphPiece) {
  const [hx, hy] = piece.origin;
  for (let k = 0; k < tr.part.length; k++) {
    const flip = tr.part[k] === 1 ? -1 : 1;
    if (Math.abs(hx + flip * tr.loc[2 * k] - piece.pts[2 * k]) > 0.15 || Math.abs(hy + tr.loc[2 * k + 1] - piece.pts[2 * k + 1]) > 0.15) {
      console.error(`cassette: reel point ${k} rebuilds off its outline — keep the runtime's reel in step with scripts/icons/morphs/cassette.mjs`);
      return;
    }
  }
}

// ---- state --------------------------------------------------------------------------------

type Phase = "load" | "play" | "stop";

interface Reel {
  /** How far the hub has turned (degrees, counter-clockwise on screen). */
  x: number;
  /** Outer radius of its pack now. */
  R: number;
  /** Wound (1) or a gathered crescent (0). */
  curl: Spring;
  /** Folding back up for the exit. */
  folding: boolean;
}

interface State {
  phase: Phase;
  reels: [Reel, Reel];
  /** Share of the tape wound onto the right reel. */
  tape: number;
  /** The motor: 0 stopped … 1 at speed. */
  motor: Spring;
  /** The box's depth and the bridge's (top face, holes, slits): 0 flat … 1 full. */
  depth: Spring;
  slab: Spring;
  /** Seconds until the bridge opens after the box pops (−1 = not waiting). */
  slabIn: number;
  /** Resolves a natural exit once the reels have folded back. */
  release: (() => void) | null;
  leaving: boolean;
  /** The case's progress last frame (see `piece`). */
  q: number;
  /** The box's centre, which the tape thumps about. */
  cx: number;
  cy: number;
  /** This frame's hits (none until the reels are wound): the tape's size, the depth pumped out, the packs' swell. */
  thump: number;
  pumped: number;
  swell: number;
  // per-piece scratch for blend()
  tr: Travel;
  /** Travel progress, the bridge's (lower) path's for y, and how far the crescent has thinned into its stroke. */
  e: number;
  ey: number;
  thin: number;
  /** Box and bridge: how far from the flat pose toward the 3D one (0..1), and how much further its back faces stand out on the beat (× depth). */
  lam: number;
  pump: number;
  /** Reel: its crescents' scale, how far across B has flipped (1 on A … −1 opposite), the hub's size and its teeth's turn, the hub's centre. */
  scale: number;
  flip: number;
  hub: number;
  cos: number;
  sin: number;
  hx: number;
  hy: number;
}

const newReel = (): Reel => ({ x: 0, R: PACKS.full, curl: spring(), folding: false });

/** Start playing: wind the reels, pop the box (the bridge follows), run the motor. */
function play(s: State) {
  s.phase = "play";
  for (const r of s.reels) {
    r.folding = false;
    aim(r.curl, 1, WIND);
  }
  aim(s.depth, 1, POP);
  if (s.slab.to !== 1) s.slabIn = SLAB_DELAY;
  aim(s.motor, 1, MOTOR);
}

/** Fold a reel back into its crescent; once both are folding, flatten the box. */
function fold(s: State, r: Reel) {
  r.folding = true;
  aim(r.curl, 0, FOLD);
  if (s.reels.every((q) => q.folding)) {
    aim(s.depth, 0, FOLD);
    aim(s.slab, 0, FOLD);
    s.slabIn = -1;
  }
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
    tape: PACKS.start,
    motor: spring(),
    depth: spring(),
    slab: spring(),
    slabIn: -1,
    release: null,
    leaving: false,
    q: 0,
    cx: 0,
    cy: 0,
    thump: 1,
    pumped: 0,
    swell: 1,
    tr: { kind: "box", from: NONE, proto: NONE, base: NONE, k: NONE, dx: 0, dy: 0, part: new Uint8Array(0), loc: NONE, R: 0, tooth: 0, seam: 0 },
    e: 0,
    ey: 0,
    thin: 0,
    lam: 0,
    pump: 0,
    scale: 1,
    flip: 1,
    hub: 0,
    cos: 1,
    sin: 0,
    hx: 0,
    hy: 0,
  }),

  // Re-entered while folding home: play on from wherever things are (the springs keep their momentum).
  onEnter(s) {
    if (!s.leaving) return;
    s.leaving = false;
    release(s);
    // Caught with the case open, the case shutting again starts it, so the reels never wind outside it.
    if (s.q < SHUT) s.phase = "load";
    else play(s);
  },

  frame(s, t, dt) {
    const live = clamp01(Math.min(s.reels[0].curl.x, s.reels[1].curl.x));
    s.thump = 1 + HIT.thump.size * live * hit(t, HIT.thump.at);
    s.pumped = HIT.pump.size * live * hit(t, HIT.pump.at);
    s.swell = 1 + HIT.swell.size * live * hit(t, HIT.swell.at);

    if (s.slabIn >= 0) {
      s.slabIn -= dt;
      if (s.slabIn < 0) aim(s.slab, 1, POP);
    }
    stepSpring(s.motor, dt);
    stepSpring(s.depth, dt);
    stepSpring(s.slab, dt);

    const speed = TAPE * Math.max(0, s.motor.x) * (1 + WOW.amp * Math.sin(TAU * WOW.hz * t) + HIT.surge.size * live * hit(t, HIT.surge.at));
    s.tape = Math.min(1, s.tape + (PACKS.rate * speed * dt) / TAPE);
    // area is conserved: what leaves the left pack lands on the right
    const span = PACKS.full ** 2 - PACKS.empty ** 2;
    s.reels[0].R = Math.sqrt(PACKS.full ** 2 - s.tape * span);
    s.reels[1].R = Math.sqrt(PACKS.empty ** 2 + s.tape * span);

    for (const r of s.reels) {
      stepSpring(r.curl, dt);
      r.x += (speed / r.R / D2R) * dt;
      // running down: fold up as the reels slow, so the slow-down flows straight into the crescents
      if (s.phase === "stop" && !r.folding && s.motor.x < FOLD_BELOW) fold(s, r);
    }
    if (s.release && s.reels.every((r) => r.folding && r.curl.x <= FOLDED)) release(s);
  },

  piece(s, f) {
    const tr = travelOf(f.piece, f.logo);
    s.tr = tr;
    s.leaving = f.leaving;
    const q = f.amt ** (1 + LEAD * f.leave);
    const [a, b] = WINDOW[f.i >> 1];
    // Going home, whatever the tape still has out (depth, wound reels) folds away over the top of the spring's
    // travel, so even cut short it folds while the case begins to open rather than in a frame or two.
    const gate = 1 - f.leave * (1 - over(f.amt, FOLD_Q, 1));
    s.e = over(q, a, b);

    if (tr.kind !== "reel") {
      if (f.i === 0) {
        s.q = q;
        [s.cx, s.cy] = f.piece.origin;
        if (s.phase === "load" && !f.leaving && q >= SHUT) play(s);
      }
      s.thin = over(q, a, a + THIN * (b - a));
      const bridge = tr.kind === "bridge";
      s.ey = bridge ? s.e + DROP * s.e * (1 - s.e) : s.e;
      s.lam = (bridge ? s.slab.x : s.depth.x) * gate;
      s.pump = s.pumped * s.lam;
      return;
    }

    const r = s.reels[f.i === 4 ? 0 : 1];
    const curl = r.curl.x * gate;
    // the crescent gathers inside the closing case, then winds onto its reel once the tape starts
    s.e *= GATHER + (1 - GATHER) * curl;
    s.scale = (r.R / tr.R) * s.swell;
    // B flips out of A about the hub's upright, like a page turning, to stand opposite once wound
    s.flip = 1 - 2 * curl;
    s.hub = Math.max(0, (curl - HUB_FROM) / (1 - HUB_FROM));
    // The hub turns counter-clockwise on screen, like a tape playing. Its teeth are drawn turned within a
    // tooth's turn of where the seam to them lands (see hubLoop in the build): a tooth on, they look the same.
    const half = tr.tooth / 2 - tr.seam;
    const turn = ((((r.x + half) % tr.tooth) + tr.tooth) % tr.tooth) - half;
    s.cos = Math.cos(-turn * D2R);
    s.sin = Math.sin(-turn * D2R);
    s.hx = f.piece.origin[0];
    s.hy = f.piece.origin[1];
  },

  blend(s, _f, _lx, _ly, tx, ty, k, out) {
    const tr = s.tr;
    const fx = tr.from[2 * k];
    const fy = tr.from[2 * k + 1];
    const e = s.e;
    let x: number;
    let y: number;
    if (tr.kind !== "reel") {
      // Thin the crescent into its proto stroke where it stands...
      const px = fx + (tr.proto[2 * k] - fx) * s.thin;
      const py = fy + (tr.proto[2 * k + 1] - fy) * s.thin;
      // ...and bend that into the live shape: its depth λ of the way out, its back faces pumped on the beat.
      // Past full depth (the pop's overshoot, the pump) only the depth itself grows, so points tucked
      // into the outline stay there.
      const more = tr.k[k] * (s.pump + (s.lam > 1 ? s.lam - 1 : 0));
      const lam = clamp01(s.lam);
      const lx = tr.base[2 * k] + (tx - tr.base[2 * k]) * lam + tr.dx * more;
      const ly = tr.base[2 * k + 1] + (ty - tr.base[2 * k + 1]) * lam + tr.dy * more;
      x = px + (lx - px) * e;
      y = py + (ly - py) * s.ey;
    } else {
      // Reel: the hub grows about its centre and its teeth turn; the crescents scale with the pack.
      const part = tr.part[k];
      let lx = tr.loc[2 * k];
      let ly = tr.loc[2 * k + 1];
      if (part === 3) {
        const turned = lx * s.cos - ly * s.sin;
        ly = (lx * s.sin + ly * s.cos) * s.hub;
        lx = turned * s.hub;
      } else if (part === 2) {
        lx *= s.hub;
        ly *= s.hub;
      } else {
        lx *= s.scale;
        ly *= s.scale;
      }
      // Close the crescent onto its place on the reel (B's twin on A), and flip B across.
      const gx = fx + (s.hx + lx - fx) * e - s.hx;
      x = s.hx + (part === 1 ? gx * s.flip : gx);
      y = fy + (s.hy + ly - fy) * e;
    }
    // the whole tape thumps on the kick
    out[0] = s.cx + (x - s.cx) * s.thump;
    out[1] = s.cy + (y - s.cy) * s.thump;
  },

  // Natural end: run the motor down, folding each reel back up as it slows; the case opens once both have folded.
  beforeLeave(s) {
    return new Promise<void>((resolve) => {
      s.release = resolve;
      if (s.phase === "play") aim(s.motor, 0, RUN_DOWN);
      s.phase = "stop";
    });
  },

  // Interrupted (or the natural exit going on): stop short and fold up while the shapes fold home.
  onLeave(s) {
    if (s.phase === "play") aim(s.motor, 0, HALT);
    s.phase = "stop";
    release(s);
    for (const r of s.reels) if (!r.folding) fold(s, r);
  },

  busy: (s) => s.phase === "play" || s.slabIn >= 0 || !resting(s.motor) || !resting(s.depth) || !resting(s.slab) || s.reels.some((r) => !resting(r.curl)),
});
