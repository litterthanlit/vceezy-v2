import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { CENTER } from "./fx";
import { defineMorph } from "./types";

/**
 * 808: the logo becomes Siri's wave in ink, playing an 808.
 *
 * In: the crescents flatten onto the centre line, the line stretches out
 * across the width, and the waves rise out of it. Each ring becomes one wave,
 * pinched to points at both ends: its left crescent the lobes the wave swings
 * up into, its right crescent the lobes it swings down into, all on a thin
 * spine. Every wave is drawn in translucent ink, so where waves overlap the
 * ink deepens — Siri's overlapping panes of light, in reverse.
 *
 * Hold: each wave keeps flowing sideways and breathing on its own, and an 808
 * pattern plays over them. Every hit lands as two lobes, one up and one down,
 * that swell in about a tenth of a second and run apart, sliding across the
 * other waves, bouncing off the ends and dying away over a few tenths; the
 * boom on the one throws a wide pair through the main waves and an echo
 * through the inner ones. Every lobe is a closed-form function of the pattern
 * clock, so the motion is fast but can't jitter.
 *
 * Out: the pattern plays to the next boom, which ebbs; the waves sink back
 * onto the line and the line breaks back up into the logo's crescents.
 *
 * The rest geometry comes from scripts/icons/morphs/sub808.mjs: every piece
 * is a lens on one shared grid, and this file moves its edge points.
 */

const [CX, CY] = CENTER;

// ---- groove -----------------------------------------------------------------------------
// Times are seconds on the pattern clock (0 = the first boom); places are the
// wave's own x, −2 … 2 from tip to tip.

const STEP = 0.24; // eighths at 125 bpm
/** Steps per bar; the pattern repeats every bar. */
const BAR = 8;
/** The first boom lands once every piece is this far into the morph. */
const ARRIVED = 0.92;
/** A lobe's rise time constant (s): it swells to its top in about a tenth of a second, starting flat so it never kicks. */
const RISE = 0.04;
/** Wave heights saturate smoothly toward full scale (±1): gently enough that a crest pressed into it stays round. */
const saturate = (e: number) => e / (1 + e ** 4) ** 0.25;
/** Wave smoothing, rise and fall (s): keeps the waves continuous when the pattern restarts on re-entry. */
const ATTACK = 0.03;
const RELEASE = 0.08;

/** What a hit launches: a lobe up on wave `up` and one down on wave `down`, running apart from a place within ±spread. */
interface Hit {
  /** Height of the up lobe (the down lobe is a little smaller, by chance). */
  a: number;
  /** Half-width of each lobe. */
  w: number;
  /** How fast it dies away (s). */
  fall: number;
  /** How fast the two run apart (per s). */
  v: number;
  up: number;
  down: number;
  spread: number;
  /** A second pair the hit throws the other way, from the same place. */
  echo?: Hit;
}
const ECHO: Hit = { a: 0.55, w: 0.75, fall: 0.42, v: 1.2, up: 3, down: 2, spread: 0 };
/** The one: a wide pair through the main waves, and its echo through the inner ones. */
const BOOM: Hit = { a: 1, w: 1.15, fall: 0.55, v: 1.8, up: 0, down: 1, spread: 0.15, echo: ECHO };
const KNOCK: Hit = { a: 0.95, w: 0.8, fall: 0.4, v: 2.2, up: 1, down: 0, spread: 0.6 };
/** An 808 slide: a quicker pair that glides across the inner waves. */
const SLIDE: Hit = { a: 0.8, w: 0.75, fall: 0.36, v: 2.8, up: 2, down: 3, spread: 0.9 };
/** One bar: BOOM . slide KNOCK . slide KNOCK . (3 + 3 + 2). */
const PATTERN: readonly (Hit | null)[] = [BOOM, null, SLIDE, KNOCK, null, SLIDE, KNOCK, null];
/** The closing boom dies away this much faster, so the waves are flat by the time the logo opens. */
const LAST = 0.6;
/** Steps of history that still ring out: by then even the longest fall has died to under 0.3% of its top. */
const LOOKBACK = 14;

/**
 * Each wave's own flow under the hits, outermost first: how many radians it
 * turns per unit across, how fast it slides (rad/s; the sign is its
 * direction), its height and how fast that breathes (rad/s).
 */
const FLOW = [
  { F: 1.9, speed: 3.2, amp: 0.46, breathe: 1.9 },
  { F: 2.3, speed: -2.6, amp: 0.4, breathe: 2.4 },
  { F: 2.7, speed: 3.8, amp: 0.34, breathe: 3.1 },
  { F: 1.6, speed: -3, amp: 0.28, breathe: 1.4 },
];
const WAVES = FLOW.length;

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 0x9e37, 0x85ebca6b) ^ Math.imul(b + 0x7f4a, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (p: number, a: number, b: number) => {
  const u = clamp01((p - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/** Siri's attenuation, a little wider: flat through the middle, pinched to nothing toward the tips. */
const att = (x: number) => (4 / (4 + (0.8 * x) ** 4)) ** 4;

/** A lobe's profile across its width (d = −1 … 1): a raised cosine, meeting the line it sits on without a corner. */
const crest = (d: number) => (d > -1 && d < 1 ? Math.cos((Math.PI / 2) * d) ** 2 : 0);

/** A lobe's height `a` s after launch, peaking at 1: (1 − e^(−a/RISE))² e^(−a/fall), normalised. */
function swell(a: number, fall: number) {
  if (a <= 0) return 0;
  const r = RISE / fall;
  const x = r / (2 + r); // the envelope peaks where e^(−a/RISE) = x
  return ((1 - Math.exp(-a / RISE)) ** 2 * Math.exp(-a / fall)) / ((1 - x) ** 2 * x ** r);
}

/** Folds a place onto −2 … 2 as if it bounced off both tips. */
const fold = (p: number) => {
  const q = (((p + 2) % 8) + 8) % 8;
  return q < 4 ? q - 2 : 6 - q;
};

/** One lobe: launched `at` on a wave at place x, swinging up (+1) or down (−1), sliding at v, with its hit's height, half-width and fall. */
interface Lobe {
  at: number;
  wave: number;
  sign: number;
  x: number;
  v: number;
  a: number;
  w: number;
  fall: number;
  /** This frame: its signed height and where it is. */
  h: number;
  pos: number;
}

// ---- geometry (mirrors the grid in scripts/icons/morphs/sub808.mjs) ------------------------

/** Places along each edge between the two tips (N = 128 points: two tips and two edges). */
const GRID = 63;
const gridX = (j: number) => -2 + (4 * j) / (GRID + 1);
/** The spine's profile along the wave: full mid-wave, pinched to nothing at the tips. */
const SPINE = Float64Array.from({ length: GRID + 2 }, (_, j) => Math.sin((Math.PI * j) / (GRID + 1)) ** 0.9);

interface Look {
  half: number;
  A: number;
  spine: number;
  alpha: number;
}

interface PieceData {
  look: Look;
  /** Per rest point: its grid place (0 … GRID + 1) and edge (−1 upper, 1 lower, 0 a tip). */
  place: Int16Array;
  edge: Int8Array;
}

function need(m: MorphMeta | undefined, key: string): number {
  const v = m?.[key];
  if (typeof v !== "number") throw new Error(`808: piece meta is missing "${key}" — run npm run icons`);
  return v;
}

const cache = new WeakMap<MorphPiece, PieceData>();

function pieceData(piece: MorphPiece): PieceData {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const look: Look = { half: need(m, "half"), A: need(m, "A"), spine: need(m, "spine"), alpha: need(m, "alpha") };
  const pts = piece.pts;
  const n = pts.length >> 1;
  d = { look, place: new Int16Array(n), edge: new Int8Array(n) };
  const seen = new Int16Array(GRID + 2);
  for (let k = 0; k < n; k++) {
    const j = Math.max(0, Math.min(GRID + 1, Math.round(((pts[2 * k] - CX + look.half) * (GRID + 1)) / (2 * look.half))));
    d.place[k] = j;
    d.edge[k] = j === 0 || j === GRID + 1 ? 0 : pts[2 * k + 1] < CY ? -1 : 1;
    seen[j] += 1;
  }
  // Development guard: every place must hold one point per edge (one per tip), as the build lays them out.
  if (process.env.NODE_ENV !== "production" && (need(m, "grid") !== GRID || seen.some((c, j) => c !== (j === 0 || j === GRID + 1 ? 1 : 2)))) {
    console.error("808: the generated outline is not a lens on the shared grid — sub808.ts no longer mirrors scripts/icons/morphs/sub808.mjs");
  }
  cache.set(piece, d);
  return d;
}

// ---- state --------------------------------------------------------------------------------

interface State {
  /** Pattern clock, and whether it has started (on arrival). */
  c: number;
  started: boolean;
  /** Seconds on screen: the flow's clock, which never restarts. */
  time: number;
  /** Last step allowed to fire, and when the flow falls silent. */
  stop: number;
  quietAt: number;
  release: (() => void) | null;
  releaseAt: number;
  /** The lobes still ringing this frame: the first `n` of a fixed pool, refilled in frame(). */
  lobes: Lobe[];
  n: number;
  /** Each wave's height at every grid place (−1 … 1, + up), smoothed. */
  g: Float64Array[];
  /** How far the waves have risen out of the line (0 … 1), from the pieces' progress. */
  rise: number;
  // per piece, set in piece()
  d: PieceData | null;
  /** Its wave, and whether it draws the lobes above the line (left crescents) or below. */
  wave: number;
  up: boolean;
  sq: number;
  mx: number;
  my: number;
}

function addLobe(s: State, at: number, wave: number, sign: number, x: number, v: number, a: number, hit: Hit, fall: number) {
  const L = s.lobes[s.n++];
  L.at = at;
  L.wave = wave;
  L.sign = sign;
  L.x = x;
  L.v = v;
  L.a = a;
  L.w = hit.w;
  L.fall = fall;
}

/** The lobes step j launched: its hit's pair (and echo), running apart from where it landed, a little unevenly. */
function launch(s: State, j: number) {
  const hit = PATTERN[j % BAR];
  if (!hit) return;
  const at = j * STEP;
  const r = (k: number) => hash(j, k);
  const dir = r(0) < 0.5 ? -1 : 1;
  const x = hit.spread * (2 * r(1) - 1);
  const last = j === s.stop ? LAST : 1;
  for (let h: Hit | undefined = hit, side = dir; h; h = h.echo, side = -side) {
    const v = h.v * (0.85 + 0.3 * r(2));
    addLobe(s, at, h.up, 1, x, side * v, h.a, h, h.fall * last);
    addLobe(s, at, h.down, -1, x, -side * v * (0.8 + 0.4 * r(3)), h.a * (0.75 + 0.25 * r(4)), h, h.fall * last);
  }
}

/** Cut the music where it is: nothing new fires, everything rings out to the line. */
function cut(s: State) {
  s.stop = Math.min(s.stop, Math.floor(s.c / STEP));
  s.quietAt = Math.min(s.quietAt, s.c);
}

export const sub808 = defineMorph<State>({
  // Critically damped: the line stretches and the waves rise without a snap.
  spring: { stiffness: 100, damping: 20 },
  leaveSpring: { stiffness: 80, damping: 18 },
  stagger: 0.08,
  // All rings sink and break back up together, so no crescent lands inside a half-collapsed lens.
  leaveStagger: 0,
  // Minimum hold; beforeLeave then plays on to the next boom and lets it ebb.
  holdMs: 2400,

  init: () => ({
    c: 0,
    started: false,
    time: 0,
    stop: Infinity,
    quietAt: Infinity,
    release: null,
    releaseAt: 0,
    lobes: Array.from({ length: 4 * (LOOKBACK + 1) }, () => ({ at: 0, wave: 0, sign: 1, x: 0, v: 0, a: 0, w: 1, fall: 1, h: 0, pos: 0 })),
    n: 0,
    g: Array.from({ length: WAVES }, () => new Float64Array(GRID + 2)),
    rise: 0,
    d: null,
    wave: 0,
    up: true,
    sq: 0,
    mx: 0,
    my: 0,
  }),

  // Entered, or re-entered while sinking back (state kept): the pattern starts over from the boom on arrival.
  onEnter(s) {
    s.started = false;
    s.c = 0;
    s.stop = Infinity;
    s.quietAt = Infinity;
    s.release?.();
    s.release = null;
  },

  frame(s, _t, dt, ctx) {
    if (!s.started && !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED)) s.started = true;
    if (s.started) s.c += dt;
    s.time += dt;
    const c = s.c;
    const t = s.time;
    let low = 1;
    for (const p of ctx.progress) low = Math.min(low, clamp01(p));
    // the waves rise once every piece has (nearly) landed on the line, and sink before any leaves it
    s.rise = smooth(low, 0.45, 0.95);

    s.n = 0;
    if (s.started) {
      const now = Math.min(Math.floor(c / STEP), s.stop);
      for (let j = Math.max(0, now - LOOKBACK); j <= now; j++) launch(s, j);
    }
    for (let i = 0; i < s.n; i++) {
      const L = s.lobes[i];
      const a = c - L.at;
      L.h = L.sign * L.a * swell(a, L.fall);
      L.pos = fold(L.x + L.v * a);
    }
    const quiet = c < s.quietAt ? 1 : Math.exp(-(c - s.quietAt) / 0.15);
    for (let w = 0; w < WAVES; w++) {
      const g = s.g[w];
      const F = FLOW[w];
      const amp = quiet * F.amp * (0.65 + 0.35 * Math.sin(F.breathe * t + w * 2.1));
      for (let j = 1; j <= GRID; j++) {
        const x = gridX(j);
        let e = amp * Math.sin(F.F * x - F.speed * t - w * 1.3);
        for (let i = 0; i < s.n; i++) {
          const L = s.lobes[i];
          if (L.wave === w) e += L.h * crest((x - L.pos) / L.w);
        }
        const target = saturate(e * att(x));
        const tau = Math.abs(target) > Math.abs(g[j]) ? ATTACK : RELEASE;
        g[j] += (target - g[j]) * (dt ? 1 - Math.exp(-dt / tau) : 0);
      }
    }
    if (s.release && c >= s.releaseAt) {
      s.release();
      s.release = null;
    }
  },

  piece(s, f) {
    s.d = pieceData(f.piece);
    // both crescents of a ring draw its wave: the left one the lobes above the line, the right one those below
    s.wave = f.i >> 1;
    s.up = f.i % 2 === 0;
    // Flatten onto the centre line first, stretch along it, then rise into the wave.
    const q = f.amt;
    s.sq = smooth(q, 0, 0.4);
    s.mx = smooth(q, 0.15, 0.85);
    s.my = smooth(q, 0.45, 1);
  },

  point(s, _f, _x, _y, k, out) {
    const { look, place, edge } = s.d!;
    const j = place[k];
    out[0] = CX - look.half + (2 * look.half * j) / (GRID + 1);
    const side = edge[k];
    if (!side) {
      out[1] = CY;
      return;
    }
    const h = look.A * s.rise * s.g[s.wave][j];
    // the lobe on this piece's side of the line, if the wave swings that way here; else just the spine
    const lobe = s.up === side < 0 ? Math.max(0, s.up ? h : -h) : 0;
    out[1] = CY + side * (look.spine * SPINE[j] + lobe);
  },

  blend(s, _f, lx, ly, tx, ty, _k, out) {
    const fy = CY + (ly - CY) * (1 - 0.95 * s.sq);
    out[0] = lx + (tx - lx) * s.mx;
    out[1] = fy + (ty - fy) * s.my;
  },

  // Translucent once it has left the logo, so overlaps deepen; solid again before it lands back.
  opacity: (_s, f) => 1 - (1 - pieceData(f.piece).look.alpha) * smooth(f.amt, 0.3, 0.8),

  // Natural end: play on to the next boom, let it ebb, then sink.
  beforeLeave(s) {
    if (!s.started) return Promise.resolve();
    const end = Math.ceil((Math.floor(s.c / STEP) + 1) / BAR) * BAR;
    s.stop = end;
    s.quietAt = end * STEP;
    s.releaseAt = s.quietAt + 0.55;
    return new Promise<void>((resolve) => (s.release = resolve));
  },

  // Interrupted (or after the last boom): cut the music and sink straight back.
  onLeave(s) {
    cut(s);
    s.release?.();
    s.release = null;
  },

  // The waves keep flowing for as long as they are on screen.
  busy: () => true,
});
