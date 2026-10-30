import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { need } from "./dots";
import { CENTER } from "./fx";
import { defineMorph } from "./types";

const N = 128;
const RAD = Math.PI / 180;
const [CX, CY] = CENTER;

// ---- groove -------------------------------------------------------------------------
// Times are seconds on the pattern clock, which starts once the speaker has
// landed. Every hit lands on an exact step time and everything it moves is an
// analytic response of the clock, so the motion is snappy but can't jitter.

/** Eighths at 118 bpm. */
const STEP = 60 / 118 / 2;
/** A bar of eighths, by strength: the beats (even steps) also send out a wave of air; the eighths between only pump the cone. */
const PATTERN = [1, 0.45, 0.85, 0.5, 0.95, 0.45, 0.85, 0.55];
/** The first downbeat, this long after the music starts. */
const DROP = 0.18;
/** The music only starts once every piece is this far into the morph. */
const ARRIVED = 0.92;
/** A natural exit leaves this long after its last beat: the cone has rung out and the air has all but settled. */
const EXIT_AFTER = 0.32;

/**
 * A hit as the cone feels it, `a` s after it lands: out in ATTACK, then a
 * spring back damped just short of critical, so it settles with one small
 * dip past rest and is still well before the next eighth.
 */
const ATTACK = 0.035;
const RING = 2 * Math.PI * 5.5;
const DAMP = 24;
const RUNG = 0.5;
function punch(a: number) {
  if (a <= 0 || a >= RUNG) return 0;
  if (a < ATTACK) return Math.sin((Math.PI / 2) * (a / ATTACK));
  const t = a - ATTACK;
  return Math.exp(-DAMP * t) * (Math.cos(RING * t) + (DAMP / RING) * Math.sin(RING * t));
}
/** How much a full hit grows the surround's radius and the dust cap (shares): the cap rides the cone toward the viewer, the surround barely moves. */
const RING_PUMP = 0.07;
const CAP_PUMP = 0.3;

// ---- the air ------------------------------------------------------------------------
// Every beat moves each arc on a stage (subwoofer.mjs AIR): born just clear
// of the cabinet, then where the inner arc rests, then the outer, then gone.
// There are two arcs a side, so on a beat the outer one flies off and fades
// out over DIE, and the same piece comes back as the newborn, fading in over
// FADE as it lands on the inner stage: the two swap places on every beat. At
// rest the inner arcs (L1 R1) are a beat old and the outer (L0 R0) two.

/** A beat moves an arc on a stage critically damped with this time constant (s), finishing by the next beat. */
const GLIDE = 0.07;
const BEAT = 2 * STEP;
const rise = (a: number) => 1 - (1 + a / GLIDE) * Math.exp(-a / GLIDE);
const glide = (a: number) => (a <= 0 ? 0 : a >= BEAT ? 1 : rise(a) / rise(BEAT));
const DIE = 0.08;
const FADE = 0.1;

// ---- transit ------------------------------------------------------------------------
// Logo → subwoofer, as windows of each piece's morph progress. Every point
// starts on its logo crescent (meta `from`, paired with the stroke point for
// point) and travels to its live place. The arcs and the cabinet's halves are
// crescents already turned the right way, so they travel straight, and so
// does the innermost ")", shrinking into the dust cap with its tips drawn
// together on the cap's left. The innermost "(" turns in polar coordinates
// about the centre, keeping its middle on the left while its tips sweep round
// the right to meet in the ring. The cap goes first, clearing the right side
// for the ring's tips, and the cabinet closes before the arcs land.
// Subwoofer → logo plays the same windows backwards.

const WINDOW = {
  cap: [0, 0.55],
  ring: [0.05, 0.8],
  cabinet: [0, 0.75],
  air: [0.15, 1],
} as const;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (p: number, [a, b]: readonly [number, number]) => {
  const u = clamp01((p - a) / (b - a));
  return u * u * (3 - 2 * u);
};

// ---- pieces -------------------------------------------------------------------------

interface Air {
  /** Its radius and half-span (rad) at rest, and its middle's angle. */
  r: number;
  span: number;
  mid: number;
  /** subwoofer.mjs AIR. */
  stage: readonly number[];
  half: readonly number[];
}

/**
 * Per point: where it starts (`from`); for a round piece, its centreline
 * angle (rad) and its offset from the centreline at rest, out from the centre
 * (n) and along the direction of increasing angle (t).
 */
type Part = { from: Float64Array; phi: Float64Array; n: Float64Array; t: Float64Array } & (
  | { role: "cabinet" }
  /** The two arcs a side swap on every beat: slot 0 is the pair resting outer (L0 R0), slot 1 inner. */
  | { role: "air"; air: Air; slot: number }
  /** Its centreline radius. */
  | { role: "cap"; r: number }
  /** Its centreline radius; and per point, where it starts in polar coordinates about the centre, unwound to the nearer turn of where it lands. */
  | { role: "ring"; r: number; fa: Float64Array; fr: Float64Array }
);

const cache = new WeakMap<MorphPiece, Part>();
const NONE = new Float64Array(0);

const list = (m: MorphMeta | undefined, key: string): readonly number[] => {
  const v = m?.[key];
  if (typeof v !== "object") throw new Error(`subwoofer: piece meta is missing "${key}" — run npm run icons`);
  return v;
};

/** subwoofer.mjs `span`: an arc's half-span (rad) at radius r. */
function span({ stage, half }: Air, r: number) {
  const g = r < stage[1] ? 0 : r < stage[2] ? 1 : 2;
  return Math.asin((half[g] + ((half[g + 1] - half[g]) * (r - stage[g])) / (stage[g + 1] - stage[g])) / r);
}

function partOf(piece: MorphPiece): Part {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const role = m?.role;
  const pts = piece.pts;
  const from = Float64Array.from(list(m, "from"));
  if (role === "cabinet") {
    d = { role, from, phi: NONE, n: NONE, t: NONE };
    cache.set(piece, d);
    return d;
  }
  const r = need(m, "r", "subwoofer");
  const phi = Float64Array.from(list(m, "phi"), (a) => a * RAD);
  const n = new Float64Array(N);
  const t = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    const x = pts[2 * k] - CX;
    const y = pts[2 * k + 1] - CY;
    const c = Math.cos(phi[k]);
    const s = Math.sin(phi[k]);
    n[k] = x * c + y * s - r;
    t[k] = y * c - x * s;
  }
  // Development guard: every point must lie on its stroke near its centreline angle, or `phi` no longer matches `pts`.
  if (process.env.NODE_ENV !== "production") {
    const h = need(m, "w", "subwoofer") / 2;
    for (let k = 0; k < N; k++) {
      if (Math.abs(n[k]) > h + 0.2 || Math.abs(t[k]) > h + 0.2) {
        console.error(`subwoofer: the ${role}'s point ${k} is off its stroke — its meta no longer lines up with its points (check logoOrder in subwoofer.mjs)`);
        break;
      }
    }
  }
  if (role === "air") {
    const stage = list(m, "stage");
    const air: Air = { r, span: 0, mid: need(m, "mid", "subwoofer") * RAD, stage, half: list(m, "half") };
    air.span = span(air, r);
    // Development guard: span() must reproduce the arc the build drew.
    if (process.env.NODE_ENV !== "production") {
      let reach = 0;
      for (let k = 0; k < N; k++) reach = Math.max(reach, Math.abs(phi[k] - air.mid));
      if (Math.abs(reach - air.span) > 0.001) console.error("subwoofer: span() no longer mirrors scripts/icons/morphs/subwoofer.mjs");
    }
    d = { role, from, phi, n, t, air, slot: need(m, "rest", "subwoofer") === 2 ? 0 : 1 };
  } else if (role === "cap") {
    d = { role, from, phi, n, t, r };
  } else {
    const fa = new Float64Array(N);
    const fr = new Float64Array(N);
    for (let k = 0; k < N; k++) {
      const x = from[2 * k] - CX;
      const y = from[2 * k + 1] - CY;
      const land = phi[k] + Math.atan2(t[k], r + n[k]);
      const a = Math.atan2(y, x);
      fa[k] = a + 2 * Math.PI * Math.round((land - a) / (2 * Math.PI));
      fr[k] = Math.hypot(x, y);
    }
    d = { role: "ring", from, phi, n, t, r, fa, fr };
  }
  cache.set(piece, d);
  return d;
}

// ---- state --------------------------------------------------------------------------

/** A hit: when it landed, and how hard. */
interface Hit {
  t: number;
  amp: number;
}

/**
 * wait   morphing in: everything holds its rest pose
 * run    the groove plays
 * out    a natural exit: no new hits, waiting for the air to settle
 */
type Phase = "wait" | "run" | "out";

interface State {
  phase: Phase;
  /** Pattern clock (s); 0 until the music starts. */
  c: number;
  /** Next step to fire, and the last allowed to. */
  next: number;
  stop: number;
  /** The latest hits, and how many have been heard. */
  hits: Hit[];
  heard: number;
  /** Beats heard: beat b lands at DROP + b × BEAT and sends its wave out in slot b % 2. */
  beats: number;
  /** The cone's excursion this frame: 1 = a full hit, out toward the viewer; negative = sucked in. */
  push: number;
  release: (() => void) | null;
  // per piece, set in piece()
  d: Part | null;
  /** Live radius and half-span of an arc, its opacity, and how far its piece is into its window. */
  r: number;
  span: number;
  alpha: number;
  e: number;
  /** The driver's live scale: its centreline radius, and its offsets (the cap grows whole, the ring keeps its weight). */
  g: number;
  gn: number;
}

const HEARD = 4;

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

/** Where arc slot j is this frame: its radius and opacity. */
function arcAt(s: State, A: Air, slot: number) {
  const [s0, s1, s2, s3] = A.stage;
  s.alpha = 1;
  const last = s.beats - 1;
  if (last < 0) {
    s.r = slot === 0 ? s2 : s1;
    return;
  }
  const age = s.c - (DROP + last * BEAT);
  if (last % 2 !== slot) {
    // born a beat before the last: gliding from the inner stage to the outer
    s.r = s1 + (s2 - s1) * glide(age);
    return;
  }
  if (age < DIE) {
    // the outgoing arc flies off and fades out
    s.r = s2 + (s3 - s2) * glide(age);
    s.alpha = 1 - smooth(age / DIE, [0, 1]);
    return;
  }
  // the newborn
  s.r = s0 + (s1 - s0) * glide(age);
  s.alpha = smooth((age - DIE) / FADE, [0, 1]);
}

/**
 * Subwoofer. The logo's crescents close into a cabinet seen square on: the
 * innermost pair into its driver (the surround ring and the dust cap), the
 * next into the cabinet, and the outer two pairs into arcs of sound either
 * side.
 *
 * Once it has landed it plays at 118 bpm: hits on the beats and lighter ones
 * on the eighths between. Every hit snaps the cone out toward the viewer in
 * 35 ms (the dust cap swells, the surround barely) and springs it back with
 * one small dip past rest. Every beat also sends a wave out both sides: the
 * inner arcs glide out to the outer place while the outer ones fly off and
 * fade, coming back as the new inner arcs. Nothing changes weight.
 */
export const subwoofer = defineMorph<State>({
  spring: { stiffness: 120, damping: 17 },
  // every piece moves at once: the windows above set the order it builds in
  stagger: 0,
  // Minimum hold; beforeLeave then plays on until the arcs are back in their rest places.
  holdMs: 1800,

  init: () => ({
    phase: "wait",
    c: 0,
    next: 0,
    stop: Infinity,
    hits: Array.from({ length: HEARD }, () => ({ t: -Infinity, amp: 0 })),
    heard: 0,
    beats: 0,
    push: 0,
    release: null,
    d: null,
    r: 0,
    span: 0,
    alpha: 1,
    e: 0,
    g: 1,
    gn: 1,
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
      if (s.next > s.stop) continue;
      s.hits[s.heard++ % HEARD] = { t, amp: PATTERN[s.next % PATTERN.length] };
      if (s.next % 2 === 0) s.beats = s.next / 2 + 1;
    }
    let push = 0;
    for (const h of s.hits) push += h.amp * punch(s.c - h.t);
    s.push = push;
    if (s.phase === "out" && s.c >= DROP + s.stop * STEP + EXIT_AFTER) settle(s);
  },

  piece(s, f) {
    const d = (s.d = partOf(f.piece));
    s.e = smooth(f.p, WINDOW[d.role]);
    if (d.role === "air") {
      arcAt(s, d.air, d.slot);
      s.span = span(d.air, s.r) / d.air.span;
    } else if (d.role !== "cabinet") {
      s.g = 1 + (d.role === "cap" ? CAP_PUMP : RING_PUMP) * s.push;
      s.gn = d.role === "cap" ? s.g : 1;
      s.r = d.r * s.g;
    }
  },

  point(s, _f, x, y, k, out) {
    const d = s.d!;
    if (d.role === "cabinet") {
      out[0] = x;
      out[1] = y;
      return;
    }
    let a = d.phi[k];
    let n = d.n[k];
    let t = d.t[k];
    if (d.role === "air") a = d.air.mid + (a - d.air.mid) * s.span;
    else {
      n *= s.gn;
      t *= s.gn;
    }
    const c = Math.cos(a);
    const sn = Math.sin(a);
    out[0] = CX + (s.r + n) * c - t * sn;
    out[1] = CY + (s.r + n) * sn + t * c;
  },

  blend(s, _f, _lx, _ly, tx, ty, k, out) {
    const d = s.d!;
    const e = s.e;
    if (d.role === "ring") {
      // turn about the centre: angle and radius each travel straight from the crescent's to the live driver's
      const ln = s.r + d.n[k] * s.gn;
      const lt = d.t[k] * s.gn;
      const at = d.phi[k] + Math.atan2(lt, ln);
      const a = d.fa[k] + (at - d.fa[k]) * e;
      const r = d.fr[k] + (Math.hypot(ln, lt) - d.fr[k]) * e;
      out[0] = CX + r * Math.cos(a);
      out[1] = CY + r * Math.sin(a);
      return;
    }
    const fx = d.from[2 * k];
    const fy = d.from[2 * k + 1];
    out[0] = fx + (tx - fx) * e;
    out[1] = fy + (ty - fy) * e;
  },

  opacity(s, f) {
    return s.d?.role === "air" ? 1 - f.amt * (1 - s.alpha) : 1;
  },

  // Natural end: play on to the next beat that leaves the arcs in their rest slots, and leave as they settle.
  beforeLeave(s) {
    if (s.phase !== "run") return Promise.resolve();
    s.phase = "out";
    let stop = s.next;
    while (stop % 4 !== 2) stop++;
    s.stop = stop;
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  onLeave(s) {
    s.stop = Math.min(s.stop, s.next - 1);
    settle(s);
  },

  busy: () => true,
});
