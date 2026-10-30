import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { need } from "./dots";
import { CENTER } from "./fx";
import { defineMorph, type Vec } from "./types";

const N = 128;
const RAD = Math.PI / 180;

// ---- groove -------------------------------------------------------------------------
// Times are seconds on the pattern clock, which starts once the speaker has
// landed. Every hit lands on an exact step time and everything it moves is an
// analytic response of the clock, so the motion is fast but can't jitter.

/** Sixteenths at 118 bpm. */
const STEP = 60 / 118 / 4;
/** A bar of sixteenths, by strength: BOOM . ba ta BOOM . ba ta | BOOM . ba ta BOOM . ba ta — an eighth-note pump, accented on the beat */
const PATTERN = [1, 0, 0.55, 0.25, 0.85, 0, 0.55, 0.3, 0.95, 0, 0.55, 0.25, 0.85, 0, 0.6, 0.35];
/**
 * Hits this strong launch a front; the ghost notes between only move the
 * cone. The fronts go to the four front pieces in turn (SLOT), so a step
 * always fills the same piece, and after every fourth front the pieces hold
 * the fronts oldest (R0) to youngest (R3) — the order they go home in.
 */
const FRONT = 0.5;
const SLOT = (() => {
  let n = 0;
  return PATTERN.map((a) => (a >= FRONT ? n++ % 4 : -1));
})();
/** The first downbeat, after the oldest front at rest has flown out. */
const DROP = 0.32;
/** How long a front flies (s): never longer than a piece waits for its next front. */
const LIFE = 0.98;
/** A natural exit leaves this long after R3's front, while it is still young. */
const EXIT_AFTER = 0.1;

// Development guard: the pattern deals its fronts in whole rounds of four, and
// a piece's front has flown out before the piece is dealt its next one.
if (process.env.NODE_ENV !== "production") {
  const fronts = SLOT.filter((n) => n >= 0).length;
  if (fronts % 4) console.error(`subwoofer: PATTERN has ${fronts} fronts a bar, not a multiple of 4`);
  SLOT.forEach((n, i) => {
    if (n < 0) return;
    let j = i + 1;
    while (SLOT[j % SLOT.length] !== n) j++;
    if ((j - i) * STEP < LIFE) console.error(`subwoofer: step ${i}'s front piece gets its next front ${((j - i) * STEP).toFixed(2)}s later, before LIFE (${LIFE}s) is up`);
  });
}
/** The music only starts once every piece is this far into the morph. */
const ARRIVED = 0.92;

/** A hit as the cone feels it, `a` s after it lands: out in ATTACK, then a damped spring back through rest and home, rung out by RUNG. */
const ATTACK = 0.04;
const RING = 2 * Math.PI * 4.2;
const DAMP = 11;
const RUNG = 1;
function punch(a: number) {
  if (a <= 0 || a >= RUNG) return 0;
  if (a < ATTACK) return Math.sin((Math.PI / 2) * (a / ATTACK));
  const t = a - ATTACK;
  return Math.exp(-DAMP * t) * (Math.cos(RING * t) + (DAMP / RING) * Math.sin(RING * t));
}
/** A front swells from nothing to full weight this fast as it leaves the cone (s). */
const SWELL = 0.05;

// ---- the air ---------------------------------------------------------------------------
// Every front-launching hit shoves all the air in flight out by JUMP × its
// strength (in a front's places, 0 … 1 of the way out) as the cone throws
// it: picking up speed over the cone's attack, then coasting to a stop.
// Between hits it drifts out at DRIFT. So the fronts stay as far apart as
// the hits that launched them, and the whole field pumps with the groove.

const JUMP = 0.24;
const DRIFT = 0.25;
/** A shove's time constant (s): critically damped, so it moves fastest SHOVE after its hit. */
const SHOVE = 0.035;
/** A shove has finished moving the air by this long after its hit (s). */
const SHOVEN = 0.4;
const rise = (a: number) => 1 - (1 + a / SHOVE) * Math.exp(-a / SHOVE);
function shove(a: number) {
  if (a <= 0) return 0;
  if (a >= SHOVEN) return 1;
  return rise(a) / rise(SHOVEN);
}

// ---- the punch ------------------------------------------------------------------------
// The cone rides its axis toward the viewer, which in 3/4 points right: the
// opening and the cap slide right and grow, the far wall flattens. The
// basket recoils the other way.

const CONE_THROW = 6;
const CONE_GROW = 0.03;
const CONE_FLAT = 0.8;
const CAP_THROW = 42;
const CAP_GROW = 0.28;
const RECOIL = 14;
const RECOIL_SQUASH = 0.02;

// ---- geometry (mirrors scripts/icons/morphs/subwoofer.mjs) ------------------------------------

/** Points on the cone's outline (subwoofer.mjs CONE_N) and per edge of a front (FRONT_N). */
const CONE_N = { inner: 14, outer: 57, cap: 41 };
const FRONT_N = N / 2;

const L = { s: 1, d: 0, tip2: 0 };
/** subwoofer.mjs `lune`: the inner edge of the ")" lune on an ellipse of half-width rx, into L. */
function lune(rx: number, w: number, tip: number) {
  const ct = Math.cos(tip * RAD);
  const m = ct - 1 + w / rx;
  L.s = (ct * ct - 1 - m * m) / (2 * m);
  L.d = (L.s - 1) * rx + w;
  L.tip2 = Math.acos((rx * ct + L.d) / (L.s * rx)) / RAD;
}

/** Writes points `from`…`to` of an n-step ellipse arc a0 → a1 (deg) into buf from point index `at`; returns the next index. */
function arc(buf: Float64Array, at: number, cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number, from: number, to: number) {
  for (let i = from; i <= to; i++, at++) {
    const a = (a0 + ((a1 - a0) * i) / n) * RAD;
    buf[2 * at] = cx + rx * Math.cos(a);
    buf[2 * at + 1] = cy + ry * Math.sin(a);
  }
  return at;
}

interface Cone {
  x: number;
  y: number;
  rx: number;
  ry: number;
  w: number;
  tip: number;
  cx: number;
  crx: number;
  cry: number;
}

/** subwoofer.mjs `coneOutline`. */
function coneOutline(buf: Float64Array, c: Cone) {
  lune(c.rx, c.w, c.tip);
  const ix = c.x - L.d;
  const irx = L.s * c.rx;
  const iry = L.s * c.ry;
  const { inner, outer, cap } = CONE_N;
  let k = arc(buf, 0, ix, c.y, irx, iry, 0, L.tip2, inner, 0, inner);
  k = arc(buf, k, c.x, c.y, c.rx, c.ry, c.tip, -c.tip, outer, 1, outer - 1);
  k = arc(buf, k, ix, c.y, irx, iry, -L.tip2, 0, inner, 0, inner);
  arc(buf, k, c.cx, c.y, c.crx, c.cry, 0, 360, cap, 0, cap);
}

/** subwoofer.mjs AIR, and the centre line. */
interface Air {
  y: number;
  x: readonly number[];
  h: readonly number[];
  bulge: readonly number[];
  span: number;
  w: number;
  thin: number;
}

/** subwoofer.mjs `frontOutline`: the front at place e, w thick. */
function frontOutline(buf: Float64Array, A: Air, e: number, w: number) {
  const bulge = A.bulge[0] + (A.bulge[1] - A.bulge[0]) * e;
  const a = bulge / (1 - Math.cos(A.span * RAD));
  const b = (A.h[0] + (A.h[1] - A.h[0]) * e) / Math.sin(A.span * RAD);
  const x = A.x[0] + (A.x[1] - A.x[0]) * e - a;
  w = Math.min(w, 0.8 * bulge);
  lune(a, w, A.span);
  const k = arc(buf, 0, x, A.y, a, b, -A.span, A.span, FRONT_N, 0, FRONT_N);
  arc(buf, k, x - L.d, A.y, L.s * a, L.s * b, L.tip2, -L.tip2, FRONT_N, 1, FRONT_N - 1);
}

// ---- transit --------------------------------------------------------------------------------
// Logo → subwoofer, as windows of each piece's morph progress p. The right
// crescents ")))" are already pressure fronts: each travels straight into
// its front. The left ones build the speaker. The logo's crescents are arcs
// of ellipses about LOGO_ASPECT times as wide as tall round the logo centre,
// and the rim is an ellipse round the face's centre, so the outer two turn
// in elliptic polar coordinates about a centre moving from one to the other,
// their aspect easing between: every in-between is a clean arc.
//   L0  the outer "(" draws in as the side wall
//   L1  the "(" closes round into the rim, a "C" whose tips sweep round to
//       meet at its far side
//       Both gather to their places early, clearing the fronts' way.
//   L2  the "(" shrinks away into the face's centre; from there the four
//       heads, still points, spread to their places (every seam is walked
//       out and back between two of them, so none ever shows) and pop out
//       like rivets
//   L3  the innermost "(" rolls left into the cone, turning half a turn to
//       become its far wall ")" (the build lines its points up that way):
//       a crescent the whole way, its shape easing from the logo's to the
//       wall's in its own turning frame. It lands with its points spread
//       evenly round the wall, the share that becomes the dust cap round
//       the middle of its inner edge, J; they slide along the wall to their
//       own places (the cap's into J), and the cap grows out of J, sliding
//       to its place
//   R*  the fronts set off a little late, so the rim has closed before the
//       youngest arrives beside it
// Subwoofer → logo plays the same windows backwards.

const LOGO_ASPECT = 2.9;
/** The rim's "C" has gathered to its place by GATHER, and closed by CLOSE: steadily, so its tips meet at speed instead of creeping shut. */
const GATHER = [0, 0.5] as const;
const CLOSE = 0.6;
/** Screws: shrunk away over SHRINK (clearing the middle before the cone turns), spread to their places over SPREAD, popped over RIVET. */
const SHRINK = [0, 0.25] as const;
const SPREAD = [0.25, 0.4] as const;
const RIVET = [0.4, 0.8] as const;
/** Cone: the crescent rolls over ROLL, its points slide along the wall over ALONG, and the cap slides out of J over SLIDE, popping over CAP_POP. */
const ROLL = [0.04, 0.55] as const;
const ALONG = [0.55, 0.62] as const;
const SLIDE = [0.58, 0.8] as const;
const CAP_POP = [0.58, 0.95] as const;
/** The fronts start this far into the morph. */
const AIR_LAG = 0.4;
/** How far a popping head swells past its size, as a share of it. */
const KICK = 0.25;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (p: number, [a, b]: readonly [number, number]) => {
  const u = clamp01((p - a) / (b - a));
  return u * u * (3 - 2 * u);
};
/** A head popping in: grows to its size over the window, swelling KICK past it on the way. */
const pop = (p: number, w: readonly [number, number]) => {
  const u = smooth(p, w);
  return u + KICK * Math.sin(Math.PI * u);
};

// ---- pieces ---------------------------------------------------------------------------------

/**
 * Generator indices (coneOutline) of J, the middle of the far wall's inner
 * edge, where the seam to the cap leaves (last on the way round) and comes
 * back (first): the cap runs J_OUT + 1 … N − 1.
 */
const J_IN = 0;
const J_OUT = 2 * CONE_N.inner + CONE_N.outer;
const CAP_MID = (J_OUT + N) / 2;

/**
 * Where generator point j sits round the far wall, as λ = 0 … 1 from J down
 * the inner edge to the lower tip (¼), back along the outer edge to the
 * upper tip (¾) and down the inner edge to J again: a quarter for each half
 * of the inner edge and a half for the outer, the shares coneOutline gives
 * them. The cap's points sit at J.
 */
function wallAt(j: number) {
  const { inner, outer } = CONE_N;
  if (j <= inner) return (0.25 * j) / inner;
  if (j < inner + outer) return 0.25 + (0.5 * (j - inner)) / outer;
  if (j <= J_OUT) return 0.75 + (0.25 * (j - inner - outer)) / inner;
  return j < CAP_MID ? 1 : 0;
}

interface Body {
  /** The face's centre: the basket recoils about it. */
  fx: number;
  fy: number;
}
type Part =
  /** Per point: its elliptic angle and radius about the logo centre, then about the face (unwound to the nearer turn); and the face's height / width. */
  | ({ role: "wall" | "rim"; polar: Float64Array; aspect: number } & Body)
  /** Per point: its offset from its screw head's centre at rest. */
  | ({ role: "screws"; off: Float64Array } & Body)
  /**
   * Per point: 0 the far wall, 1 J, 2 the cap; where it lands round the wall
   * (λ, spread evenly with the cap's share round J) and where it belongs
   * (wallAt). The logo crescent's centre, and the far wall's at rest: the
   * centres the roll turns about.
   */
  | ({ role: "cone"; cone: Cone; map: Int16Array; kind: Uint8Array; even: Float64Array; lam: Float64Array; from: Vec; to: Vec } & Body)
  /** Its front's place and age at rest. */
  | { role: "air"; air: Air; slot: number; e: number; u: number; map: Int16Array };

const cache = new WeakMap<MorphPiece, Part>();
const buf = new Float64Array(2 * N);

const list = (m: MorphMeta | undefined, key: string): readonly number[] => {
  const v = m?.[key];
  if (typeof v !== "object") throw new Error(`subwoofer: piece meta is missing "${key}" — run npm run icons`);
  return v;
};

/**
 * Rest point k of `piece` is point map[k] of the rebuilt outline in buf: the
 * build step rotates (and may reverse) each outline to line it up with its
 * logo crescent. Development guard: the rebuild must reproduce the outline.
 */
function mapOnto(piece: MorphPiece): Int16Array {
  const pts = piece.pts;
  let best = Infinity;
  let shift = 0;
  let dir = 1;
  for (const dd of [1, -1]) {
    for (let s = 0; s < N; s++) {
      let worst = 0;
      for (let k = 0; k < N && worst < best; k++) {
        const j = (((s + dd * k) % N) + N) % N;
        worst = Math.max(worst, Math.hypot(pts[2 * k] - buf[2 * j], pts[2 * k + 1] - buf[2 * j + 1]));
      }
      if (worst < best) {
        best = worst;
        shift = s;
        dir = dd;
      }
    }
  }
  if (process.env.NODE_ENV !== "production" && best > 0.2) {
    console.error(`subwoofer: the rebuilt ${piece.meta?.role} is ${best.toFixed(2)} units off the generated outline at rest — subwoofer.ts no longer mirrors scripts/icons/morphs/subwoofer.mjs`);
  }
  return Int16Array.from({ length: N }, (_, k) => (((shift + dir * k) % N) + N) % N);
}

/** A piece's static data, built once from its target (`piece`) and its logo crescent (`logo`). */
function partOf(piece: MorphPiece, logo: readonly number[]): Part {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const role = m?.role;
  const pts = piece.pts;
  const num = (key: string) => need(m, key, "subwoofer");
  if (role === "air") {
    const air: Air = {
      y: num("y"),
      x: list(m, "x"),
      h: list(m, "h"),
      bulge: list(m, "bulge"),
      span: num("span"),
      w: num("w"),
      thin: num("thin"),
    };
    const e = num("e");
    const u = num("u");
    frontOutline(buf, air, e, air.w * (1 - u) ** air.thin);
    d = { role: "air", air, slot: num("slot"), e, u, map: mapOnto(piece) };
  } else {
    const fx = num("fx");
    const fy = num("fy");
    if (role === "cone") {
      const cone: Cone = { x: num("x"), y: num("y"), rx: num("rx"), ry: num("ry"), w: num("w"), tip: num("tip"), cx: num("cx"), crx: num("crx"), cry: num("cry") };
      coneOutline(buf, cone);
      const map = mapOnto(piece);
      const kind = Uint8Array.from(map, (j) => (j > J_OUT ? 2 : j === J_OUT || j === J_IN ? 1 : 0));
      const from: Vec = [0, 0];
      const to: Vec = [0, 0];
      let walls = 0;
      for (let k = 0; k < N; k++) {
        from[0] += logo[2 * k] / N;
        from[1] += logo[2 * k + 1] / N;
        if (kind[k]) continue;
        to[0] += pts[2 * k];
        to[1] += pts[2 * k + 1];
        walls++;
      }
      to[0] /= walls;
      to[1] /= walls;
      const even = Float64Array.from(map, (j) => ((j - CAP_MID + N) % N) / N);
      const lam = Float64Array.from(map, wallAt);
      // Development guard: wallAt and wallPoint must land every wall point on coneOutline's.
      if (process.env.NODE_ENV !== "production") {
        const inner = new Float64Array(4);
        innerEdge(cone, inner);
        const q: Vec = [0, 0];
        for (let j = 0; j <= J_OUT; j++) {
          wallPoint(cone, inner, wallAt(j), q);
          if (Math.hypot(q[0] - buf[2 * j], q[1] - buf[2 * j + 1]) > 0.01) {
            console.error(`subwoofer: wallAt(${j}) is off the cone's far wall — it no longer mirrors coneOutline`);
            break;
          }
        }
      }
      d = { role: "cone", fx, fy, cone, map, kind, even, lam, from, to };
    } else if (role === "screws") {
      const hx = num("hx");
      const hy = num("hy");
      const off = new Float64Array(2 * N);
      for (let k = 0; k < N; k++) {
        const x = pts[2 * k] - fx;
        const y = pts[2 * k + 1] - fy;
        off[2 * k] = x - Math.sign(x) * hx;
        off[2 * k + 1] = y - Math.sign(y) * hy;
      }
      d = { role: "screws", fx, fy, off };
    } else {
      const aspect = num("fry") / num("frx");
      const polar = new Float64Array(4 * N);
      for (let k = 0; k < N; k++) {
        const lu = logo[2 * k] - CENTER[0];
        const lv = (logo[2 * k + 1] - CENTER[1]) * LOGO_ASPECT;
        const tu = pts[2 * k] - fx;
        const tv = (pts[2 * k + 1] - fy) / aspect;
        const aL = Math.atan2(lv, lu);
        let aT = Math.atan2(tv, tu);
        aT += 2 * Math.PI * Math.round((aL - aT) / (2 * Math.PI));
        polar.set([aL, Math.hypot(lu, lv), aT, Math.hypot(tu, tv)], 4 * k);
      }
      d = { role: role === "rim" ? "rim" : "wall", fx, fy, polar, aspect };
    }
  }
  cache.set(piece, d);
  return d;
}

/** The far wall's inner edge, as coneOutline draws it for the cone in L: centre x, radii, tip angle. */
const innerEdge = (c: Cone, into: Float64Array) => into.set([c.x - L.d, L.s * c.rx, L.s * c.ry, L.tip2]);

/** The point λ (wallAt) round the far wall of cone c, whose inner edge is `inner`, into out. */
function wallPoint(c: Cone, inner: Float64Array, lam: number, out: Vec) {
  if (lam > 0.25 && lam < 0.75) {
    const a = c.tip * (1 - 4 * (lam - 0.25)) * RAD;
    out[0] = c.x + c.rx * Math.cos(a);
    out[1] = c.y + c.ry * Math.sin(a);
  } else {
    const a = (lam < 0.5 ? lam : lam - 1) * 4 * inner[3] * RAD;
    out[0] = inner[0] + inner[1] * Math.cos(a);
    out[1] = c.y + inner[2] * Math.sin(a);
  }
}

// ---- state ------------------------------------------------------------------------------------

/** A hit: when it landed, and how hard. */
interface Hit {
  t: number;
  amp: number;
}
/** A front in flight: the hit that launched it (one at rest dates from the music's start, at its rest place and age). */
interface Front extends Hit {
  rest: boolean;
}

/**
 * wait   morphing in: everything holds its rest pose
 * run    the groove plays
 * out    a natural exit: no new hits, waiting for the last to ring out
 */
type Phase = "wait" | "run" | "out";

interface State {
  phase: Phase;
  /** Pattern clock (s); 0 until the music starts. */
  c: number;
  /** Next step to fire, and the last allowed to. */
  next: number;
  stop: number;
  /** The latest hits, ghost notes too (the cone still feels them), and how many have been heard. */
  hits: Hit[];
  heard: number;
  /** The latest front-launching hits (they shove the air), and how many there have been. */
  kicks: Hit[];
  kicked: number;
  /** Per front piece, R0 … R3 (SLOT). */
  fronts: Front[];
  /** The cone's excursion this frame: 1 = a full hit, out toward the viewer; negative = sucked in. */
  push: number;
  release: (() => void) | null;
  // per piece, set in piece()
  d: Part | null;
  cone: Cone;
  /** The basket's recoil: scale about the face's centre, then shift. */
  sc: number;
  dx: number;
  /** Cone transit: the live far wall's inner edge (innerEdge); J and the cap's centre, live and recoiled; how far each window has run; the roll's turning frame (centre, cos, sin). */
  wall: Float64Array;
  jx: number;
  jy: number;
  cx: number;
  cy: number;
  roll: number;
  along: number;
  slide: number;
  grow: number;
  ox: number;
  oy: number;
  cos: number;
  sin: number;
}

const restFronts = (): Front[] => [0, 1, 2, 3].map(() => ({ t: 0, amp: 1, rest: true }));
/** The cone has rung out from a hit after this many more. */
const HEARD = 6;
/** Every shove on a front in flight is among the last this many: it lives through at most four. */
const KICKS = 8;

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

/**
 * Subwoofer. The logo's left crescents build a woofer turned three-quarters
 * toward the right, and its right crescents ")))" become the air it pushes.
 *
 * Once it has landed it plays a 118 bpm groove: big hits on the beats,
 * lighter ones on the eighths between, ghost notes on the sixteenths. Every
 * hit punches the cone toward the viewer, out in 40 ms and then springing
 * back through rest and home: the dust cap jumps forward and grows while the
 * dish flattens, and the basket recoils. Every hit but a ghost note also
 * fires a pressure front off the cone, swelling to full weight as the cone
 * moves, and shoves all the air in flight outward, so the whole field pumps
 * with the beat. Fronts grow taller and flatter on the way out and thin to
 * nothing over their life. They are dealt round-robin to the four right
 * crescents, and the groove never needs a fifth in flight.
 */
export const subwoofer = defineMorph<State>({
  spring: { stiffness: 120, damping: 17 },
  // every piece moves at once: the windows above set the order the speaker builds in
  stagger: 0,
  // Minimum hold; beforeLeave then plays on to the bar's last front.
  holdMs: 1800,

  init: () => ({
    phase: "wait",
    c: 0,
    next: 0,
    stop: Infinity,
    hits: Array.from({ length: HEARD }, () => ({ t: -Infinity, amp: 0 })),
    heard: 0,
    kicks: Array.from({ length: KICKS }, () => ({ t: -Infinity, amp: 0 })),
    kicked: 0,
    fronts: restFronts(),
    push: 0,
    release: null,
    d: null,
    cone: { x: 0, y: 0, rx: 0, ry: 0, w: 0, tip: 0, cx: 0, crx: 0, cry: 0 },
    sc: 1,
    dx: 0,
    wall: new Float64Array(4),
    jx: 0,
    jy: 0,
    cx: 0,
    cy: 0,
    roll: 0,
    along: 0,
    slide: 0,
    grow: 0,
    ox: 0,
    oy: 0,
    cos: 1,
    sin: 0,
  }),

  onEnter(s) {
    if (s.phase === "out") s.phase = "run";
    s.stop = Infinity;
    settle(s);
  },

  frame(s, _t, dt, ctx) {
    if (s.phase === "wait" && !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED)) s.phase = "run";
    if (s.phase === "wait") return;
    s.c += dt;
    // fire every step whose time has come (at its exact time, so a late frame changes nothing)
    for (let t = DROP + s.next * STEP; t <= s.c; t = DROP + ++s.next * STEP) {
      const at = s.next % PATTERN.length;
      const amp = PATTERN[at];
      if (!amp || s.next > s.stop) continue;
      s.hits[s.heard++ % HEARD] = { t, amp };
      if (SLOT[at] < 0) continue;
      s.kicks[s.kicked++ % KICKS] = { t, amp };
      s.fronts[SLOT[at]] = { t, amp, rest: false };
    }
    let push = 0;
    for (const h of s.hits) push += h.amp * punch(s.c - h.t);
    s.push = push;
    if (s.phase === "out" && s.c >= DROP + s.stop * STEP + EXIT_AFTER) settle(s);
  },

  piece(s, f) {
    const d = (s.d = partOf(f.piece, f.logo));
    if (d.role === "air") {
      const fr = s.fronts[d.slot];
      const age = s.c - fr.t;
      let e = (fr.rest ? d.e : 0) + DRIFT * age;
      for (const k of s.kicks) if (k.t >= fr.t) e += JUMP * k.amp * shove(s.c - k.t);
      const u = Math.min((fr.rest ? d.u : 0) + age / LIFE, 1);
      const swell = fr.rest ? 1 : Math.sin((Math.PI / 2) * Math.min(age / SWELL, 1));
      frontOutline(buf, d.air, e, d.air.w * fr.amp * swell * (1 - u) ** d.air.thin);
      return;
    }
    // the basket recoils away from the viewer: back (left) and a touch smaller
    s.sc = 1 - RECOIL_SQUASH * s.push;
    s.dx = -RECOIL * s.push;
    if (d.role !== "cone") return;
    const c = d.cone;
    const p = s.push;
    const lc = s.cone;
    const g = 1 + CONE_GROW * p;
    lc.x = c.x + CONE_THROW * p;
    lc.y = c.y;
    lc.rx = c.rx * g;
    lc.ry = c.ry * g;
    lc.w = c.w * (1 - CONE_FLAT * p);
    lc.tip = c.tip;
    const cg = 1 + CAP_GROW * p;
    lc.cx = c.cx + CAP_THROW * p;
    lc.crx = c.crx * cg;
    lc.cry = c.cry * cg;
    coneOutline(buf, lc);
    innerEdge(lc, s.wall);
    s.jx = d.fx + (buf[2 * J_IN] - d.fx) * s.sc + s.dx;
    s.jy = d.fy + (buf[2 * J_IN + 1] - d.fy) * s.sc;
    s.cx = d.fx + (lc.cx - d.fx) * s.sc + s.dx;
    s.cy = d.fy + (lc.y - d.fy) * s.sc;
    const r = (s.roll = smooth(f.p, ROLL));
    s.along = smooth(f.p, ALONG);
    s.slide = smooth(f.p, SLIDE);
    s.grow = pop(f.p, CAP_POP);
    // rolling left, so anticlockwise on screen
    s.ox = d.from[0] + (d.to[0] - d.from[0]) * r;
    s.oy = d.from[1] + (d.to[1] - d.from[1]) * r;
    s.cos = Math.cos(Math.PI * r);
    s.sin = -Math.sin(Math.PI * r);
  },

  point(s, _f, x, y, k, out) {
    const d = s.d!;
    if (d.role === "air" || d.role === "cone") {
      const j = d.map[k];
      x = buf[2 * j];
      y = buf[2 * j + 1];
      if (d.role === "air") {
        out[0] = x;
        out[1] = y;
        return;
      }
    }
    out[0] = d.fx + (x - d.fx) * s.sc + s.dx;
    out[1] = d.fy + (y - d.fy) * s.sc;
  },

  blend(s, f, lx, ly, tx, ty, k, out) {
    const d = s.d!;
    const p = f.p;
    if (d.role === "wall" || d.role === "rim") {
      // turn about a centre moving from the logo's to the face's, then land on the live (recoiling) shape
      const q = d.polar;
      // both gather to their places by GATHER; the rim's seam closes exactly, both copies reaching their angle by CLOSE
      const g = smooth(p, GATHER);
      const e = d.role === "rim" ? clamp01(p / CLOSE) : g;
      const a = q[4 * k] + (q[4 * k + 2] - q[4 * k]) * e;
      // the two radii ease separately, so the arc never swells past either end's height
      const rx = q[4 * k + 1] + (q[4 * k + 3] - q[4 * k + 1]) * g;
      const ry = q[4 * k + 1] / LOGO_ASPECT + (q[4 * k + 3] * d.aspect - q[4 * k + 1] / LOGO_ASPECT) * g;
      out[0] = CENTER[0] + (d.fx - CENTER[0]) * g + rx * Math.cos(a) + (tx - f.piece.pts[2 * k]) * p;
      out[1] = CENTER[1] + (d.fy - CENTER[1]) * g + ry * Math.sin(a) + (ty - f.piece.pts[2 * k + 1]) * p;
      return;
    }
    if (d.role === "screws") {
      const ox = d.off[2 * k] * s.sc;
      const oy = d.off[2 * k + 1] * s.sc;
      const e = smooth(p, SHRINK);
      const zx = lx + (d.fx - lx) * e;
      const zy = ly + (d.fy - ly) * e;
      const m = smooth(p, SPREAD);
      const g = pop(p, RIVET);
      out[0] = zx + (tx - ox - zx) * m + ox * g;
      out[1] = zy + (ty - oy - zy) * m + oy * g;
      return;
    }
    if (d.role === "cone") {
      const kind = d.kind[k];
      wallPoint(s.cone, s.wall, d.even[k] + (d.lam[k] - d.even[k]) * s.along, out);
      const ex = d.fx + (out[0] - d.fx) * s.sc + s.dx;
      const ey = d.fy + (out[1] - d.fy) * s.sc;
      // in the turning frame: the logo's shape easing into the wall's turned back half a turn
      const r = s.roll;
      const ux = (lx - d.from[0]) * (1 - r) - (ex - d.to[0]) * r;
      const uy = (ly - d.from[1]) * (1 - r) - (ey - d.to[1]) * r;
      out[0] = s.ox + ux * s.cos - uy * s.sin;
      out[1] = s.oy + ux * s.sin + uy * s.cos;
      if (kind === 2) {
        // the cap grows out of J
        const cx = s.jx + (s.cx - s.jx) * s.slide;
        const cy = s.jy + (s.cy - s.jy) * s.slide;
        out[0] += cx + (tx - s.cx) * s.grow - s.jx;
        out[1] += cy + (ty - s.cy) * s.grow - s.jy;
      }
      return;
    }
    const q = p > AIR_LAG ? (p - AIR_LAG) / (1 - AIR_LAG) : 0;
    out[0] = lx + (tx - lx) * q;
    out[1] = ly + (ty - ly) * q;
  },

  // Natural end: play on to the next front for R3, and leave as it flies, the fronts in going-home order.
  beforeLeave(s) {
    if (s.phase !== "run") return Promise.resolve();
    s.phase = "out";
    let stop = s.next;
    while (SLOT[stop % PATTERN.length] !== 3) stop++;
    s.stop = stop;
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  onLeave(s) {
    s.stop = Math.min(s.stop, s.next - 1);
    settle(s);
  },

  busy: () => true,
});
