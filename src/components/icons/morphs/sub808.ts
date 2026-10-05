import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { CENTER } from "./fx";
import { defineMorph } from "./types";

/**
 * 808: the logo's two nests turn on their side into one huge, slow sine — a
 * crest of four nested strands handing over to a longer, shallower trough.
 *
 * In: each nest turns a quarter clockwise about its own centre — "((((" swings
 * up into the crest, "))))" down into the trough — while the nests slide
 * apart and the strands bloom open mid-turn.
 *
 * Hold: an 808 hit, over and over. The wave coils tight (strands pulled into
 * one cord), KICKS (max excursion, strands splayed like struck bristles,
 * peaks thrown forward), the cone pulls back and the polarity flips (crest and
 * trough trade places), then the pitch glides down — the wavelength stretches
 * to the edges and the level bleeds away — and it rings out to rest.
 *
 * Out: the beat finishes on the rest pose and the nests turn back into the
 * logo. Interrupted, the wave relaxes to rest while it turns home.
 *
 * The rest geometry comes from scripts/icons/morphs/sub808.mjs via each
 * piece's `meta`; this file mirrors its `arch` / `strands` to rebuild the
 * wave every frame from live parameters, and owns the motion.
 */

const [CX, CY] = CENTER;

// ---- parameters --------------------------------------------------------------------

/** Layout of a wave parameter vector (names as in sub808.mjs; W is four strand weights). */
const A = 0;
const B = 1;
const H1 = 2;
const H2 = 3;
const GAP = 4;
const KH = 5;
const W = 6; // 6..9
const POWER = 10;
const FADE = 11;
const SIGMA = 12;
const EDGE = 13;
const DY = 14;
const SKEW = 15;
const POL = 16;
const DIMS = 17;

type Pose = Partial<Record<"a" | "b" | "H1" | "H2" | "gap" | "kH" | "fade" | "sigma" | "dy" | "skew" | "polarity", number>> & {
  W?: readonly number[];
};

/** Hold poses: absolute values over the rest wave. */
const POSES: Record<"coil" | "kick" | "rebound" | "glide", Pose> = {
  // anticipation: the wave tenses — shorter, flatter, strands pulled tight into one cord
  coil: { a: 205, b: 235, H1: 96, H2: 82, gap: 32, kH: 1, W: [28, 25, 22, 19], fade: 1, skew: -0.3, dy: 14 },
  // the hit: max excursion, strands splay apart like struck bristles, peaks thrown forward
  kick: { a: 218, b: 258, H1: 176, H2: 160, gap: 68, kH: 0.8, W: [52, 46, 40, 33], fade: 1, skew: 0.06, sigma: 1.2, dy: 12 },
  // the cone pulls back: polarity flips, crest and trough trade places
  rebound: { a: 244, b: 294, H1: 146, H2: 112, gap: 68, fade: 0.9, polarity: -1, skew: -0.45, dy: 24 },
  // the 808 glide: wavelength stretches to the edges, level bleeds away, peaks lean forward
  glide: { a: 256, b: 310, H1: 122, H2: 92, gap: 58, kH: 0.85, skew: 0.75, W: [36, 32, 28, 24], fade: 0.8, dy: 30 },
};

/** One hit, in seconds: a slow boom that rings out. */
const BEAT_S = 1.15;
/** Beat keyframes: [u (0..1 of the beat), pose, ease into it (0 smooth, 1 snap)]. */
const KEYS: readonly (readonly [number, keyof typeof POSES | "rest", number])[] = [
  [0, "rest", 0],
  [0.1, "coil", 0],
  [0.17, "kick", 1],
  [0.36, "rebound", 1], // the flips snap, so the wave only crosses flat for a blink
  [0.62, "glide", 1],
  [1, "rest", 0],
];
/** Live parameters chase the keyed pose with this time constant (s): takes the edge off a turn-round, keeps the snap. */
const FOLLOW_S = 0.012;
/** Interrupted exit: the wave relaxes to rest with this time constant (s). */
const RELAX_S = 0.1;
/** The first hit starts once every strand is this far into the morph. */
const ARRIVED = 0.95;

/** Centre-line samples per arch (sub808.mjs STEPS). */
const STEPS = 200;
const VERTS = 2 * (STEPS + 1);

// ---- helpers ------------------------------------------------------------------------

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function need(m: MorphMeta | undefined, key: string): number {
  const v = m?.[key];
  if (typeof v !== "number") throw new Error(`808: piece meta is missing "${key}" — run npm run icons`);
  return v;
}
function needList(m: MorphMeta | undefined, key: string): readonly number[] {
  const v = m?.[key];
  if (typeof v !== "object") throw new Error(`808: piece meta is missing "${key}" — run npm run icons`);
  return v;
}

function restVector(m: MorphMeta | undefined) {
  const v = new Float64Array(DIMS);
  v[A] = need(m, "a");
  v[B] = need(m, "b");
  v[H1] = need(m, "H1");
  v[H2] = need(m, "H2");
  v[GAP] = need(m, "gap");
  v[KH] = need(m, "kH");
  needList(m, "W").forEach((w, j) => (v[W + j] = w));
  v[POWER] = need(m, "power");
  v[FADE] = need(m, "fade");
  v[SIGMA] = need(m, "sigma");
  v[EDGE] = need(m, "edge");
  v[DY] = need(m, "dy");
  v[SKEW] = need(m, "skew");
  v[POL] = need(m, "polarity");
  return v;
}

function poseVector(rest: Float64Array, p: Pose) {
  const v = Float64Array.from(rest);
  if (p.a !== undefined) v[A] = p.a;
  if (p.b !== undefined) v[B] = p.b;
  if (p.H1 !== undefined) v[H1] = p.H1;
  if (p.H2 !== undefined) v[H2] = p.H2;
  if (p.gap !== undefined) v[GAP] = p.gap;
  if (p.kH !== undefined) v[KH] = p.kH;
  p.W?.forEach((w, j) => (v[W + j] = w));
  if (p.fade !== undefined) v[FADE] = p.fade;
  if (p.sigma !== undefined) v[SIGMA] = p.sigma;
  if (p.dy !== undefined) v[DY] = p.dy;
  if (p.skew !== undefined) v[SKEW] = p.skew;
  if (p.polarity !== undefined) v[POL] = p.polarity;
  return v;
}

// ---- geometry (mirrors scripts/icons/morphs/sub808.mjs) -----------------------------------------

const cx = new Float64Array(STEPS + 1);
const cy = new Float64Array(STEPS + 1);
const cum = new Float64Array(STEPS + 1);

/** Hermite half-arch height (0..1) at u with end slope m. */
const G = (u: number, m: number) => -2 * u * u * u + 3 * u * u + m * (u * u * u - 2 * u * u + u);

/** Brush outline of an arch into out (VERTS points, flat x,y): left edge, then right edge reversed. */
function arch(x0: number, x1: number, H: number, w: number, ay: number, power: number, mL: number, mR: number, peak: number, out: Float64Array) {
  const xp = x0 + (x1 - x0) * peak;
  for (let j = 0; j <= STEPS; j++) {
    const t = j / STEPS;
    if (t <= peak) {
      const u = t / peak;
      cx[j] = x0 + (xp - x0) * u;
      cy[j] = ay - H * G(u, mL);
    } else {
      const u = (1 - t) / (1 - peak);
      cx[j] = x1 + (xp - x1) * u;
      cy[j] = ay - H * G(u, mR);
    }
  }
  cum[0] = 0;
  for (let j = 1; j <= STEPS; j++) cum[j] = cum[j - 1] + Math.hypot(cx[j] - cx[j - 1], cy[j] - cy[j - 1]);
  const total = cum[STEPS] || 1;
  for (let j = 0; j <= STEPS; j++) {
    const a = Math.max(j - 1, 0);
    const b = Math.min(j + 1, STEPS);
    const len = Math.hypot(cx[b] - cx[a], cy[b] - cy[a]) || 1;
    const nx = -(cy[b] - cy[a]) / len;
    const ny = (cx[b] - cx[a]) / len;
    const hw = (w * Math.sin(Math.PI * (cum[j] / total)) ** power) / 2;
    const r = VERTS - 1 - j;
    out[2 * j] = cx[j] + nx * hw;
    out[2 * j + 1] = cy[j] + ny * hw;
    out[2 * r] = cx[j] - nx * hw;
    out[2 * r + 1] = cy[j] - ny * hw;
  }
}

/** The outline of piece i (logo order) for wave parameters P, into out. */
function strand(P: Float64Array, i: number, out: Float64Array) {
  const pol = P[POL];
  const ay = CY + P[DY] * pol;
  const c1 = CX - P[B];
  const c2 = c1 + P[A] + P[B];
  const k = i >> 1;
  const vk = (h: number) => Math.min(P[KH], (0.7 * h) / (1.5 * P[GAP]));
  const peak = 0.5 + 0.16 * P[SKEW];
  if (i % 2 === 0) {
    // crest strand k
    const off = (1.5 - k) * P[GAP];
    const ai = P[A] + off;
    const h = P[H1] + off * vk(P[H1]);
    const mJ = (P[SIGMA] * ai * 2 * (1 - peak)) / h;
    arch(c1 - ai, c1 + ai, h * pol, P[W + k], ay, P[POWER], P[EDGE], Math.min(2.9, mJ), peak, out);
  } else {
    // trough strand paired with crest strand 3 − k
    const offT = (k - 1.5) * P[GAP];
    const bi = P[B] - offT;
    const h = P[H2] - offT * vk(P[H2]);
    const mJ = (P[SIGMA] * bi * 2 * peak) / h;
    arch(c2 - bi, c2 + bi, -h * pol, P[W + k] * P[FADE], ay, P[POWER], Math.min(2.9, mJ), P[EDGE], peak, out);
  }
}

// ---- per-piece static data ---------------------------------------------------------------

interface PieceData {
  /** Rest point k sits on outline segment seg[k] → seg[k] + 1, this far along it. */
  seg: Int32Array;
  t: Float64Array;
  /** Nest pivot in the logo (from) and in the wave (to). */
  fx: number;
  fy: number;
  tx: number;
  ty: number;
}

const cache = new WeakMap<MorphPiece, PieceData>();
let rest: Float64Array | null = null;
let poses: Float64Array[] = [];
const buf = new Float64Array(VERTS * 2);

function pieceData(piece: MorphPiece, i: number): PieceData {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  if (!rest) {
    rest = restVector(m);
    poses = KEYS.map(([, name]) => (name === "rest" ? rest! : poseVector(rest!, POSES[name])));
  }
  strand(rest, i, buf);
  const pts = piece.pts;
  const n = pts.length >> 1;
  const from = needList(m, "from");
  d = { seg: new Int32Array(n), t: new Float64Array(n), fx: from[0], fy: from[1], tx: piece.origin[0], ty: piece.origin[1] };
  let worst = 0;
  for (let k = 0; k < n; k++) {
    const px = pts[2 * k];
    const py = pts[2 * k + 1];
    let best = Infinity;
    for (let j = 0; j < VERTS; j++) {
      const j2 = (j + 1) % VERTS;
      const ax = buf[2 * j];
      const ay = buf[2 * j + 1];
      const ex = buf[2 * j2] - ax;
      const ey = buf[2 * j2 + 1] - ay;
      const ll = ex * ex + ey * ey;
      const t = ll > 1e-12 ? clamp01(((px - ax) * ex + (py - ay) * ey) / ll) : 0;
      const dist = Math.hypot(ax + ex * t - px, ay + ey * t - py);
      if (dist < best) {
        best = dist;
        d.seg[k] = j;
        d.t[k] = t;
      }
    }
    worst = Math.max(worst, best);
  }
  // Development guard: the rebuilt rest wave must pass through the generated outline.
  if (process.env.NODE_ENV !== "production" && worst > 0.2) {
    console.error(`808: the rebuilt wave is ${worst.toFixed(2)} units off the generated outline at rest — sub808.ts no longer mirrors scripts/icons/morphs/sub808.mjs`);
  }
  cache.set(piece, d);
  return d;
}

// ---- motion -----------------------------------------------------------------------------------

/** Keyed beat pose at u (0..1) into out. */
function keyed(u: number, out: Float64Array) {
  let i = 0;
  while (i < KEYS.length - 2 && u >= KEYS[i + 1][0]) i++;
  const x = clamp01((u - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]));
  const e = KEYS[i + 1][2] === 1 ? 1 - (1 - x) * (1 - x) * (1 - x) : x * x * (3 - 2 * x);
  const a = poses[i];
  const b = poses[i + 1];
  for (let j = 0; j < DIMS; j++) out[j] = a[j] + (b[j] - a[j]) * e;
}

/**
 * wait   not beating yet (morphing in)
 * run    hitting
 * relax  morphing home: the wave settles to rest
 */
type Phase = "wait" | "run" | "relax";

interface State {
  phase: Phase;
  /** Beat clock in beats. */
  clock: number;
  /** A natural exit waits for the clock to reach this beat boundary. */
  exitAt: number;
  release: (() => void) | null;
  /** Live wave parameters (null until the shape data is known), and the keyed pose they chase. */
  P: Float64Array | null;
  goal: Float64Array;
  // per piece, set in piece()
  d: PieceData | null;
  bloom: number;
}

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

export const sub808 = defineMorph<State>({
  spring: { stiffness: 190, damping: 19 },
  leaveSpring: { stiffness: 240, damping: 24 },
  stagger: 0.05,
  // the nests melt a touch where they pass each other mid-turn
  fx: { goo: 0.45 },
  // Minimum hold; beforeLeave then lets the hit ring out to rest.
  holdMs: 1800,

  init: () => ({ phase: "wait", clock: 0, exitAt: Infinity, release: null, P: null, goal: new Float64Array(DIMS), d: null, bloom: 1 }),

  onEnter(s) {
    if (s.phase === "relax") s.phase = "wait";
    s.exitAt = Infinity;
  },

  frame(s, _t, dt, ctx) {
    if (!s.P) {
      if (!rest) return;
      s.P = Float64Array.from(rest);
    }
    const r = rest!;
    if (s.phase === "wait" && !ctx.leaving && ctx.progress.every((p) => p >= ARRIVED)) {
      s.phase = "run";
      s.clock = 0;
    }
    let tau = FOLLOW_S;
    if (s.phase === "run") {
      s.clock += dt / BEAT_S;
      if (s.clock >= s.exitAt) {
        s.phase = "relax";
        settle(s);
      }
    }
    if (s.phase === "run") keyed(s.clock - Math.floor(s.clock), s.goal);
    else {
      s.goal.set(r);
      if (s.phase === "relax") tau = RELAX_S;
    }
    const k = dt ? 1 - Math.exp(-dt / tau) : 0;
    for (let j = 0; j < DIMS; j++) s.P[j] += (s.goal[j] - s.P[j]) * k;
  },

  piece(s, f) {
    s.d = pieceData(f.piece, f.i);
    strand(s.P ?? rest!, f.i, buf);
    s.bloom = 1 + 0.18 * Math.sin(Math.PI * clamp01(f.p));
  },

  point(s, _f, _x, _y, k, out) {
    const d = s.d!;
    const j = d.seg[k];
    const j2 = (j + 1) % VERTS;
    const t = d.t[k];
    out[0] = buf[2 * j] + (buf[2 * j2] - buf[2 * j]) * t;
    out[1] = buf[2 * j + 1] + (buf[2 * j2 + 1] - buf[2 * j + 1]) * t;
  },

  // Each nest turns a quarter clockwise about its centre while sliding onto the wave's, blooming open mid-turn.
  blend(s, f, lx, ly, tx, ty, _k, out) {
    const d = s.d!;
    const e = f.p;
    const px = d.fx + (d.tx - d.fx) * e;
    const py = d.fy + (d.ty - d.fy) * e;
    const ux = lx - d.fx;
    const uy = ly - d.fy;
    // the target in the nest's frame, un-turned by a quarter
    const vx = ty - d.ty;
    const vy = -(tx - d.tx);
    const mx = (ux + (vx - ux) * e) * s.bloom;
    const my = (uy + (vy - uy) * e) * s.bloom;
    const th = (Math.PI / 2) * e;
    const c = Math.cos(th);
    const sn = Math.sin(th);
    out[0] = px + mx * c - my * sn;
    out[1] = py + mx * sn + my * c;
  },

  // Natural end: let the current hit ring out to rest, then turn home.
  beforeLeave(s) {
    if (s.phase !== "run") return Promise.resolve();
    return new Promise<void>((resolve) => {
      s.release = resolve;
      s.exitAt = Math.ceil(s.clock + 1e-6);
    });
  },

  onLeave(s) {
    s.phase = "relax";
    s.exitAt = Infinity;
    settle(s);
  },

  // The wave keeps ringing for as long as it is on screen.
  busy: () => true,
});
