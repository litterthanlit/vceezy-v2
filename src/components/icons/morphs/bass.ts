import type { MorphMeta, MorphPiece } from "../logo-morph-data";
import { CENTER } from "./fx";
import { defineMorph, type Vec } from "./types";

/**
 * Bass: a small woofer set inside the logo's waves — (( ◉ )).
 *
 * In: the logo's inner "( )" sinks into the centre and vanishes; the middle
 * pair rounds out and swings shut like a disc turning to face you, tips
 * reaching past their mark, into one brush ensō (the roll); the dust cap
 * blooms out of the centre through it; the outer crescents part and glide onto
 * the flanks. The driver forms drawn in and takes its first breath, sucking
 * the arrived waves in with it, and its first KICK lands on arrival and blasts
 * them back out — the speaker kicks itself into existence.
 *
 * Hold: the cone breathes in, KICKS (cap punches out, roll thins, the whole
 * driver jolts, its light swings) and the two waves on each side blast
 * outward and fatten — the inner one first, the outer a beat behind, so the
 * hit ripples out from the cone — then it rebounds, pushes again, settles.
 * Every beat ends exactly on the rest pose.
 *
 * Out: the beat lands, the cone draws one last breath, and on the snap of its
 * kick the waves are flung out onto the logo's arcs while the roll opens
 * back into "( )" and the cap collapses into the inner pair. Interrupted, the
 * cone relaxes to rest while everything flies home, each wave from where it is
 * onto its own arc.
 *
 * The rest geometry and every number describing it come from
 * scripts/icons/morphs/bass.mjs via each piece's `meta`; this file only owns
 * motion. The hold maps each REST point to its live position (`point`); the
 * transit (`blend`) runs on one clock that advances in real time, so its
 * windows below are the choreography's actual timing and a turn-round simply
 * reverses it.
 */

const [CX, CY] = CENTER;
const D = Math.PI / 180;

// ---- beat --------------------------------------------------------------------------

/** One beat (two pushes) in seconds: a boom-ba at ~86 bpm. */
const BEAT_S = 0.7;

type Keys = readonly (readonly number[])[];
/**
 * Beat keyframes: [u (0..1 of the beat), push, scale, airW, swing, ease].
 *   push   cone excursion: + punches the cap out and thins the roll; − sucks the cap in and fattens it
 *   scale  whole-driver jolt; the waves ride it, amplified (see WAVE_PULSE)
 *   airW   wave weight multiplier (fat blast on the hit)
 *   swing  light direction offset (deg): the roll's shadow belly swings on the hit
 *   ease   how the cone moves INTO this key: 0 smooth, 1 snap (fastest at the start)
 */
const KEYS: Keys = [
  [0, 0, 1, 1, 0, 0], // rest
  [0.2, -0.85, 0.95, 0.8, 0, 0], // inhale: cone sucked deep, the waves drawn in thin
  [0.3, 1, 1.09, 1.5, -16, 1], // KICK: cap punches out, roll thins, the waves blast out fat
  [0.46, -0.35, 0.975, 0.9, 8, 0], // rebound: rings back past rest
  [0.64, 0.55, 1.045, 1.25, -8, 1], // push 2: smaller
  [0.82, -0.15, 0.99, 0.95, 3, 0], // settle
  [1, 0, 1, 1, 0, 0], // rest again
];
const REST = [0, 1, 1, 0] as const;
const PUSH = 0;
const SCALE = 1;
const AIR = 2;
const SWING = 3;
const DIMS = REST.length;
/**
 * The held shot — the arrival's first kick and the final shot of a natural
 * exit: the beat's own breath, KICK and rebound, then rest. On arrival it
 * sucks in and blasts out the waves that just glided in; on the way out its
 * snap flings them home.
 */
const HELD_END = 0.66;
const HELD: Keys = [...KEYS.slice(0, 4), [HELD_END, ...REST, 0]];
/** The KICK snaps in from here (its fastest instant). */
const SNAP = KEYS[1][0];
/** A natural exit hands over this much of a beat early, so the engine's first frame home lands on the snap. */
const RELEASE_LEAD = 0.02;

/** The waves move this many times as far as the driver's jolt (inner, outer) — the outer ones have less room before the edge. */
const WAVE_PULSE = [1, 0.85];
/** Share of the beat's air weight the waves' bands take on: they swell a little, never into each other. */
const WAVE_SWELL = 0.35;
/** Ripple along each arc: logo units per unit of cone excursion, waves per radian, and speed (Hz). */
const RIPPLE = 9;
const RIPPLE_K = 5;
const RIPPLE_HZ = 2.2;
/** The outer waves follow the hold through a lag of this time constant (s): the hit ripples outward. */
const RIPPLE_S = 0.05;

/** Cone response: roll weight at full push / full suck, cap size at full push / full suck. */
const ROLL_THIN = 0.3;
const ROLL_FAT = 0.3;
const CAP_PUNCH = 0.42;
const CAP_SUCK = 0.24;

/** Seconds to cross-fade into a beat (or the held shot) from wherever the hold was. */
const ARM_S = 0.12;
/** Interrupted exit: the cone relaxes to rest with this time constant (s). */
const RELAX_S = 0.09;

// ---- transit -------------------------------------------------------------------------
// One clock u (0 = logo, 1 = woofer) advances in real time and drives every
// piece; the engine's springs only decide when the morph counts as done.

/** Seconds the transit takes at full pace, in and out. */
const IN_S = 0.68;
const OUT_S = 0.6;
/** The clock's pace eases toward its new direction with this time constant (s): a turn-round reverses, never stalls or lurches. */
const TURN_S = 0.03;
/** Within this much of the end it is heading for, the clock slows (to a quarter pace), so everything lands instead of slamming. */
const END_EASE = 0.06;
/** Leaving, u stays below this × the engine's progress, so it is home before the engine swaps the exact logo paths back in. */
const HOME_LEAD = 6;

/**
 * In, as windows of the clock. An interrupted entry plays them backwards.
 * The last ones run right up to the end, so turning round never dwells.
 */
const T = {
  waves: [0.05, 0.8], // just after the inner ring moves, the outer crescents glide (polar sweep) onto the flanks...
  part: [0.03, 0.72], // ...parting outward on the way
  form: [0.05, 0.25], // the middle pair eases into the logo-like proto crescents of the roll...
  close: [0.12, 0.88], // ...which round out and swing shut into the ensō
  sink: [0, 0.31], // the inner "( )" sinks into a dot at the cap centre...
  bloom: [0.29, 0.98], // ...and the cap blooms out of it, through the closing roll
  draw: [0.15, 1], // the driver forms drawn in, then opens to full size
} as const;
const PART = 0.03;
const DRAW = 0.12;
const BLOOM_OVER = 0.3;
/**
 * Out, as fractions of the way home (x = 1 − u). The shockwaves are flung onto
 * the logo's arcs first — fastest at launch, landing softly in ~1/3 s — and
 * overshoot them a touch before settling; the roll and the cap replay their
 * entry backwards, starting once the kick has landed.
 */
const OUT = {
  waves: 0.55,
  land: [0.35, 0.9],
  roll: [0.06, 1],
  cap: [0.1, 0.95],
} as const;
const OUT_PART = 0.03;
/** Transit clock at which the woofer has arrived: the first KICK lands here, as the cap finishes blooming. */
const ARRIVE = 0.97;
/** The held shot starts at this transit clock, so its KICK lands on arrival. */
const BEAT_AT = ARRIVE - (HELD[2][0] * BEAT_S) / IN_S;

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
const frac = (x: number) => x - Math.floor(x);
const wrap180 = (a: number) => a - 360 * Math.floor((a + 180) / 360);
const wrapPi = (a: number) => a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));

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

// ---- beat keyframes ------------------------------------------------------------------------

/** Beat pose at u (0..1) from a key list, into out. */
function keyed(keys: Keys, u: number, out: Float64Array) {
  let i = 0;
  while (i < keys.length - 2 && u >= keys[i + 1][0]) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const x = clamp01((u - a[0]) / (b[0] - a[0]));
  // The cone snaps into a hit and eases everywhere else.
  const e = b[1 + DIMS] === 1 ? 1 - (1 - x) * (1 - x) * (1 - x) : x * x * (3 - 2 * x);
  for (let j = 0; j < DIMS; j++) out[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * e;
}

// ---- geometry (mirrors scripts/icons/morphs/bass.mjs; numbers come from meta) ------------------

interface Ring {
  R: number;
  w0: number;
  w1: number;
  light: number;
  ov: number;
  tipLen: number;
  tipPow: number;
  pass: number;
  passLead: number;
  hov: number;
  htaper: number;
}

const ringW = (deg: number, light: number, w0: number, w1: number) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;

/** Envelope and outer radius of the ensō stroke at angle a (deg) — writes [env, ro]. */
function strokeAt(a: number, head: boolean, rg: Ring, out: Vec) {
  const S = rg.light - rg.ov / 2;
  const E = rg.light + 360 + rg.ov / 2;
  const M = rg.light + 180;
  const needle = (d: number) => Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, d) / rg.tipLen)) ** rg.tipPow;
  let env = Math.min(needle(a - S), needle(E - a));
  const hidden = head ? M + rg.hov - a : a - (M - rg.hov);
  env = Math.min(env, Math.min(1, Math.max(0, hidden) / rg.htaper) ** 0.5);
  const passStart = E - rg.ov - rg.passLead;
  out[0] = env;
  out[1] = rg.R - rg.pass * smooth((a - passStart) / (rg.ov + rg.passLead * 0.6));
}

// ---- per-piece static data (built once per piece, lazily) ------------------------------------

interface WaveData {
  role: "wave";
  /** 0 = inner wave (L1/R1), 1 = outer (L0/R0). */
  slot: number;
  /** Each rest point about the centre: angle (rad), radius, the middle of the band along its ray, angle from the apex (rad). */
  th: Float64Array;
  r: Float64Array;
  mid: Float64Array;
  off: Float64Array;
  cs: Float64Array;
  sn: Float64Array;
}

/** The logo's L2/R2 crescent as a half ellipse (see bass.mjs): apex distance, semi-axes, half-span, belly, profile, tip reach. */
interface Proto {
  X: number;
  rx: number;
  ry: number;
  h: number;
  W: number;
  pow: number;
  reach: number;
}

interface RollData {
  role: "roll";
  ring: Ring;
  proto: Proto;
  /** Angle (deg, inside the piece's span), its cos/sin, stroke envelope, outer radius, across (0..1), along (0..1), rest weight. */
  ang: Float64Array;
  cs: Float64Array;
  sn: Float64Array;
  env: Float64Array;
  ro: Float64Array;
  fa: Float64Array;
  sa: Float64Array;
  w: Float64Array;
  /** The proto crescent's belly profile per point. */
  protoW: Float64Array;
  /** The transit's closed shape (= the rest outline, rebuilt from the coordinates above). */
  restX: Float64Array;
  restY: Float64Array;
  span0: number;
  span1: number;
  side: number;
}

interface CapData {
  role: "cap";
  shift: number;
  w0: number;
  w1: number;
  light: number;
  /** Rest cap centre (the piece's origin), and the logo piece's centroid (where the inner crescent sinks from). */
  cx: number;
  cy: number;
  lx: number;
  ly: number;
}

type PieceData = WaveData | RollData | CapData;

const cache = new WeakMap<MorphPiece, PieceData>();
const scratch: Vec = [0, 0];

function pieceData(piece: MorphPiece, logo: readonly number[]): PieceData {
  let d = cache.get(piece);
  if (d) return d;
  const m = piece.meta;
  const pts = piece.pts;
  const role = m?.role;
  if (role === "wave") d = waveData(m, pts);
  else if (role === "roll") d = rollData(m, pts);
  else if (role === "cap") d = capData(m, piece.origin, logo);
  else throw new Error(`bass: unknown piece role "${String(role)}" — run npm run icons`);
  cache.set(piece, d);
  if (process.env.NODE_ENV !== "production") checkRest(d, pts);
  return d;
}

function waveData(m: MorphMeta | undefined, pts: readonly number[]): WaveData {
  const N = pts.length >> 1;
  const d: WaveData = {
    role: "wave",
    slot: need(m, "slot"),
    th: new Float64Array(N),
    r: new Float64Array(N),
    mid: new Float64Array(N),
    off: new Float64Array(N),
    cs: new Float64Array(N),
    sn: new Float64Array(N),
  };
  // Which way the crescent bulges: its apex direction from the centre.
  let mx = 0;
  for (let k = 0; k < N; k++) mx += pts[2 * k] - CX;
  const apex = mx < 0 ? Math.PI : 0;
  for (let k = 0; k < N; k++) {
    const x = pts[2 * k] - CX;
    const y = pts[2 * k + 1] - CY;
    const th = Math.atan2(y, x);
    const c = Math.cos(th);
    const sn = Math.sin(th);
    // The band's inner and outer edge along this ray: every crossing of the outline.
    let lo = Infinity;
    let hi = -Infinity;
    for (let j = 0; j < N; j++) {
      const j2 = (j + 1) % N;
      const ax = pts[2 * j] - CX;
      const ay = pts[2 * j + 1] - CY;
      const bx = pts[2 * j2] - CX;
      const by = pts[2 * j2 + 1] - CY;
      // ray (c, sn)·t meets segment a + (b − a)·u
      const ex = bx - ax;
      const ey = by - ay;
      const den = ex * sn - ey * c;
      if (Math.abs(den) < 1e-9) continue;
      const u = (ay * c - ax * sn) / den;
      if (u < 0 || u > 1) continue;
      const t = (ax + ex * u) * c + (ay + ey * u) * sn;
      if (t <= 0) continue;
      lo = Math.min(lo, t);
      hi = Math.max(hi, t);
    }
    const r = Math.hypot(x, y);
    d.th[k] = th;
    d.r[k] = r;
    d.mid[k] = hi > lo ? (lo + hi) / 2 : r;
    d.off[k] = Math.abs(wrapPi(th - apex));
    d.cs[k] = c;
    d.sn[k] = sn;
  }
  return d;
}

function rollData(m: MorphMeta | undefined, pts: readonly number[]): RollData {
  const w = needList(m, "w");
  const ring: Ring = {
    R: need(m, "R"),
    w0: w[0],
    w1: w[1],
    light: need(m, "light"),
    ov: need(m, "ov"),
    tipLen: need(m, "tipLen"),
    tipPow: need(m, "tipPow"),
    pass: need(m, "pass"),
    passLead: need(m, "passLead"),
    hov: need(m, "hov"),
    htaper: need(m, "htaper"),
  };
  const span = needList(m, "span");
  const pm = needList(m, "proto");
  const proto: Proto = { X: pm[0], rx: pm[1], ry: pm[2], h: pm[3], W: pm[4], pow: pm[5], reach: pm[6] };
  const head = m?.part === "head";
  const N = pts.length >> 1;
  const d: RollData = {
    role: "roll",
    ring,
    proto,
    ang: new Float64Array(N),
    cs: new Float64Array(N),
    sn: new Float64Array(N),
    env: new Float64Array(N),
    ro: new Float64Array(N),
    fa: new Float64Array(N),
    sa: new Float64Array(N),
    w: new Float64Array(N),
    protoW: new Float64Array(N),
    restX: new Float64Array(N),
    restY: new Float64Array(N),
    span0: span[0],
    span1: span[1],
    side: need(m, "side"),
  };
  for (let k = 0; k < N; k++) {
    const x = pts[2 * k] - CX;
    const y = pts[2 * k + 1] - CY;
    let a = Math.atan2(y, x) / D;
    while (a < span[0] - 1e-6) a += 360;
    while (a > span[1] + 1e-6) a -= 360;
    strokeAt(a, head, ring, scratch);
    const wk = ringW(a, ring.light, ring.w0, ring.w1) * scratch[0];
    const r = Math.hypot(x, y);
    const sa = clamp01((a - span[0]) / (span[1] - span[0]));
    d.ang[k] = a;
    d.cs[k] = Math.cos(a * D);
    d.sn[k] = Math.sin(a * D);
    d.env[k] = scratch[0];
    d.ro[k] = scratch[1];
    d.w[k] = wk;
    d.fa[k] = wk > 1e-6 ? clamp01((scratch[1] - r) / wk) : 0;
    d.sa[k] = sa;
    d.protoW[k] = Math.sin(Math.PI * sa) ** proto.pow;
  }
  // The closed transit shape, so the hold displacement is measured from exactly what the transit draws.
  rollFrame(d, 1, rollScratch);
  for (let k = 0; k < N; k++) {
    rollPoint(d, rollScratch, k, scratch);
    d.restX[k] = scratch[0];
    d.restY[k] = scratch[1];
  }
  return d;
}

function capData(m: MorphMeta | undefined, origin: readonly number[], logo: readonly number[]): CapData {
  const w = needList(m, "w");
  const N = logo.length >> 1;
  let lx = 0;
  let ly = 0;
  for (let k = 0; k < N; k++) {
    lx += logo[2 * k];
    ly += logo[2 * k + 1];
  }
  return {
    role: "cap",
    shift: need(m, "shift"),
    w0: w[0],
    w1: w[1],
    light: need(m, "light"),
    cx: origin[0],
    cy: origin[1],
    lx: lx / N,
    ly: ly / N,
  };
}

// ---- the roll while it forms --------------------------------------------------------------------

/**
 * The roll at closure g. At g = 0 each piece is the logo's own L2/R2 crescent
 * (a half ellipse, tips curling toward the centre); as g grows the ellipse
 * rounds out into the ring's circle, its centre slides onto the logo centre
 * and the piece turns to its place, so the "( )" pair's tips reach round past
 * their mark and overlap: the ensō closes. Per-point coordinates are the rest
 * outline's own, so g = 1 rebuilds it.
 */
interface RollFrame {
  g: number;
  gw: number;
  h: number;
  rx: number;
  ry: number;
  kx: number;
  ky: number;
  cs: number;
  sn: number;
}
const rollScratch: RollFrame = { g: 0, gw: 0, h: 0, rx: 0, ry: 0, kx: 0, ky: 0, cs: 1, sn: 0 };

function rollFrame(d: RollData, g: number, out: RollFrame) {
  const pr = d.proto;
  const c1 = (d.span0 + d.span1) / 2;
  const c = c1 + wrap180(d.side - c1) * (1 - g); // the near way round
  const dist = (pr.X - pr.rx) * (1 - g);
  out.g = g;
  out.gw = smooth(g);
  // tips reach past their mark, then settle
  out.h = pr.h + ((d.span1 - d.span0) / 2 - pr.h) * g + pr.reach * Math.sin(Math.PI * g);
  out.rx = pr.rx + (d.ring.R - pr.rx) * g;
  out.ry = pr.ry + (d.ring.R - pr.ry) * g;
  out.cs = Math.cos(c * D);
  out.sn = Math.sin(c * D);
  out.kx = CX + dist * out.cs;
  out.ky = CY + dist * out.sn;
}

function rollPoint(d: RollData, rf: RollFrame, k: number, out: Vec) {
  const W0 = d.proto.W * d.protoW[k];
  const W = W0 + (d.w[k] - W0) * rf.gw;
  const inset = rf.g * (d.ring.R - d.ro[k]);
  const fw = d.fa[k] * W;
  const ex = rf.rx - inset - fw;
  const ey = rf.ry - inset - fw * (rf.ry / rf.rx);
  const ph = (d.sa[k] - 0.5) * 2 * rf.h * D;
  const u = ex * Math.cos(ph);
  const v = ey * Math.sin(ph);
  out[0] = rf.kx + u * rf.cs - v * rf.sn;
  out[1] = rf.ky + u * rf.sn + v * rf.cs;
}

// ---- state ----------------------------------------------------------------------------------------

/**
 * wait   not beating: on the way in (the held shot starts as the shape nears arrival)
 * intro  the held shot on arrival
 * run    the groove
 * exit   the held shot of a natural exit (its snap starts the morph home)
 * relax  interrupted on the way home: the cone relaxes to rest
 */
type Phase = "wait" | "intro" | "run" | "exit" | "relax";

interface State {
  phase: Phase;
  /** Beat clock in beats: the groove (run) or the held shot (intro / exit). */
  clock: number;
  /** Live hold [push, scale, airW, swing], and the snapshot a (re)start cross-fades from. */
  hold: Float64Array;
  from: Float64Array;
  /** The hold as the outer waves feel it: lagging behind (see RIPPLE_S). */
  lag: Float64Array;
  arm: number;
  /** A natural exit is waiting for the groove clock to reach this beat boundary. */
  exitAt: number;
  release: (() => void) | null;
  leaving: boolean;
  /** Transit clock (0 = logo, 1 = woofer), its pace (1/s), and whether it plays the way-home choreography. */
  u: number;
  uv: number;
  out: boolean;
  // per piece, set in piece() for point() / blend()
  d: PieceData | null;
  /** Seconds the woofer has been on screen (drives the ripple). */
  time: number;
  /** Wave: live radial scale, band weight, ripple height (logo units) and phase. */
  wsc: number;
  wth: number;
  wrip: number;
  wph: number;
  /** Roll: live light (deg), weights, jolt. */
  light: number;
  w0: number;
  w1: number;
  scale: number;
  /** Cap: live centre and size ratio. */
  ccx: number;
  ccy: number;
  ck: number;
  /** Transit: polar weight (waves), proto blend (roll), closure (roll), cap stage, scale about the centre. */
  g: number;
  e: number;
  m: number;
  sink: boolean;
  rf: RollFrame;
}

const initState = (): State => ({
  phase: "wait",
  clock: 0,
  hold: Float64Array.from(REST),
  from: Float64Array.from(REST),
  lag: Float64Array.from(REST),
  arm: 1,
  exitAt: Infinity,
  release: null,
  leaving: false,
  u: 0,
  uv: 0,
  out: false,
  d: null,
  time: 0,
  wsc: 1,
  wth: 1,
  wrip: 0,
  wph: 0,
  light: 0,
  w0: 0,
  w1: 0,
  scale: 1,
  ccx: CX,
  ccy: CY,
  ck: 1,
  g: 0,
  e: 0,
  m: 1,
  sink: false,
  rf: { g: 0, gw: 0, h: 0, rx: 0, ry: 0, kx: 0, ky: 0, cs: 1, sn: 0 },
});

/** The piece's live parameters for hold h (stashed in s for point()). */
function live(s: State, d: PieceData, h: Float64Array) {
  if (d.role === "wave") {
    // The jolt carries the air with it, amplified: drawn in on the breath, blasted out on the kick.
    s.wsc = 1 + WAVE_PULSE[d.slot] * (h[SCALE] - 1);
    s.wth = 1 + WAVE_SWELL * (h[AIR] - 1);
    // The cone's excursion shivers along each arc, running from the apex out to the tips.
    s.wrip = RIPPLE * Math.abs(h[PUSH]);
    s.wph = s.time * RIPPLE_HZ * 2 * Math.PI + d.slot * 1.3;
    return;
  }
  const kick = Math.max(h[PUSH], 0);
  const suck = Math.max(-h[PUSH], 0);
  const deep = 1 - ROLL_THIN * kick + ROLL_FAT * suck;
  s.scale = h[SCALE];
  if (d.role === "roll") {
    s.light = d.ring.light + h[SWING];
    s.w0 = d.ring.w0 * Math.sqrt(deep);
    s.w1 = d.ring.w1 * deep;
    return;
  }
  // Cap: centred toward the (swung) light by the live roll's weight range; punched out or sucked in.
  const w0 = d.w0 * Math.sqrt(deep);
  const w1 = d.w1 * deep;
  const off = ((w1 - w0) / 2) * d.shift * h[SCALE];
  const light = (d.light + h[SWING]) * D;
  s.ccx = CX + off * Math.cos(light);
  s.ccy = CY + off * Math.sin(light);
  s.ck = h[SCALE] * (1 + CAP_PUNCH * kick - CAP_SUCK * suck);
}

/** Rest point → live point, from the parameters live() stashed. */
function livePoint(s: State, d: PieceData, x: number, y: number, k: number, out: Vec) {
  if (d.role === "wave") {
    // The logo's own arc, pushed out along its rays, its band swelled, a ripple running through it.
    const mid = d.mid[k];
    const r = mid * s.wsc + (d.r[k] - mid) * s.wth + s.wrip * Math.sin(RIPPLE_K * d.off[k] - s.wph);
    out[0] = CX + r * d.cs[k];
    out[1] = CY + r * d.sn[k];
  } else if (d.role === "roll") {
    // Same place across the stroke, live weight (light swung, cone pushed), whole driver jolted.
    const w = ringW(d.ang[k], s.light, s.w0, s.w1) * d.env[k];
    const r = (d.ro[k] - d.fa[k] * w) * s.scale;
    out[0] = CX + r * d.cs[k];
    out[1] = CY + r * d.sn[k];
  } else {
    out[0] = s.ccx + (x - d.cx) * s.ck;
    out[1] = s.ccy + (y - d.cy) * s.ck;
  }
}

/**
 * Development guard for the mirrored formulas above: at the rest hold the
 * live mapping must reproduce the generated outline. If bass.mjs changes a
 * formula and this file doesn't follow, say so instead of drifting silently.
 */
let probe: State | null = null;
const REST_HOLD = Float64Array.from(REST);
const probeOut: Vec = [0, 0];
function checkRest(d: PieceData, pts: readonly number[]) {
  const s = (probe ??= initState());
  live(s, d, REST_HOLD);
  let worst = 0;
  for (let k = 0; k < pts.length >> 1; k++) {
    livePoint(s, d, pts[2 * k], pts[2 * k + 1], k, probeOut);
    worst = Math.max(worst, Math.hypot(probeOut[0] - pts[2 * k], probeOut[1] - pts[2 * k + 1]));
  }
  if (worst > 0.2) {
    console.error(`bass: the live mapping is ${worst.toFixed(2)} units off the generated ${d.role} outline at rest — bass.ts no longer mirrors scripts/icons/morphs/bass.mjs`);
  }
}

function settle(s: State) {
  const r = s.release;
  s.release = null;
  r?.();
}

/** Start a held shot from wherever the hold is. */
function heldShot(s: State, phase: "intro" | "exit") {
  s.phase = phase;
  s.clock = 0;
  s.exitAt = Infinity;
  s.from.set(s.hold);
  s.arm = 0;
}

/** (Re)start the groove, cross-fading the cone into it. */
function groove(s: State) {
  s.phase = "run";
  s.clock = 0;
  s.exitAt = Infinity;
  s.from.set(s.hold);
  s.arm = 0;
}

export const bass = defineMorph<State>({
  // The springs only time the morph for the engine (when it counts as arrived / home); the transit clock is the choreography.
  spring: { stiffness: 6.8 * 6.8, damping: 2 * 6.8 },
  leaveSpring: { stiffness: 10 * 10, damping: 2 * 10 },
  stagger: 0,
  // Minimum hold; beforeLeave then plays on to the end of the beat and fires the last shot.
  holdMs: 1000,

  init: initState,

  onEnter(s) {
    // Re-entered while morphing home: kick back in as the shape re-forms (a final shot under way lands first).
    if (!s.leaving) return;
    s.leaving = false;
    settle(s);
    s.exitAt = Infinity;
    if (s.phase !== "exit" || s.clock >= HELD_END) s.phase = "wait";
  },

  frame(s, _t, dt, ctx) {
    s.time += dt;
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

    // ---- hold ----
    const h = s.hold;
    if (s.phase === "wait" && !s.leaving && s.u >= BEAT_AT) heldShot(s, "intro");
    if (s.phase === "intro" || s.phase === "run" || s.phase === "exit") s.clock += dt / BEAT_S;
    if (s.phase === "run" && s.clock >= s.exitAt) {
      // The beat has landed on the rest pose: one last breath, then fire.
      const over = s.clock - s.exitAt;
      heldShot(s, "exit");
      s.clock = over;
    }

    if (s.phase === "run") {
      keyed(KEYS, frac(s.clock), h);
    } else if (s.phase === "intro" || s.phase === "exit") {
      keyed(HELD, Math.min(s.clock, HELD_END), h);
      if (s.phase === "exit" && s.clock >= SNAP - RELEASE_LEAD) settle(s);
      // Done and still wanted (the arrival, or a final shot nobody took home): groove, once fully arrived.
      if (s.clock >= HELD_END && !s.leaving && s.u >= 1) groove(s);
    } else {
      const k = dt ? 1 - Math.exp(-dt / RELAX_S) : 0;
      for (let j = 0; j < DIMS; j++) h[j] += (REST[j] - h[j]) * k;
    }

    if (s.phase !== "wait" && s.phase !== "relax" && s.arm < 1) {
      s.arm = Math.min(1, s.arm + dt / ARM_S);
      const e = smooth(s.arm);
      for (let j = 0; j < DIMS; j++) h[j] = s.from[j] + (h[j] - s.from[j]) * e;
    }
    const lk = dt ? 1 - Math.exp(-dt / RIPPLE_S) : 0;
    for (let j = 0; j < DIMS; j++) s.lag[j] += (h[j] - s.lag[j]) * lk;
  },

  piece(s, f) {
    const d = pieceData(f.piece, f.logo);
    s.d = d;
    live(s, d, d.role === "wave" && d.slot === 1 ? s.lag : s.hold);
    const u = s.u;

    if (d.role === "wave") {
      if (s.out) {
        // Flung home: fastest at launch, landing softly on the arc with a touch of overshoot.
        const x = 1 - u;
        const w = 1 - clamp01(x / OUT.waves);
        s.g = w * w * w;
        s.m = 1 + OUT_PART * hump(x, OUT.land);
      } else {
        s.g = win(u, T.waves);
        s.m = 1 + PART * hump(u, T.part);
      }
      return;
    }

    if (d.role === "roll") {
      const q = s.out ? outClock(u, OUT.roll) : u;
      s.m = 1 - DRAW * hump(q, T.draw);
      s.e = win(q, T.form);
      s.g = win(q, T.close);
      rollFrame(d, s.g, s.rf);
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
    if (s.d) livePoint(s, s.d, x, y, k, out);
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
      // The waves are the logo's own arcs: they just pick up the live motion (and part a touch) as the woofer forms.
      out[0] = CX + (lx - CX + (tx - lx) * s.g) * s.m;
      out[1] = CY + (ly - CY + (ty - ly) * s.g) * s.m;
      return;
    }
    if (d.role === "roll") {
      rollPoint(d, s.rf, k, scratch);
      // logo → proto crescent, then the live hold on top as the ensō closes
      const x = lx + (scratch[0] - lx) * s.e + (tx - d.restX[k]) * s.g;
      const y = ly + (scratch[1] - ly) * s.e + (ty - d.restY[k]) * s.g;
      out[0] = CX + (x - CX) * s.m;
      out[1] = CY + (y - CY) * s.m;
      return;
    }
    if (s.sink) {
      // the inner crescent shrinks into a dot, sliding to the cap centre
      const sc = Math.max(0.012, 1 - s.g);
      out[0] = d.lx + (lx - d.lx) * sc + (d.cx - d.lx) * s.g;
      out[1] = d.ly + (ly - d.ly) * sc + (d.cy - d.ly) * s.g;
      return;
    }
    // the cap blooms about its own live centre
    out[0] = s.ccx + (tx - s.ccx) * s.g;
    out[1] = s.ccy + (ty - s.ccy) * s.g;
  },

  // Natural end: play on to the end of this beat, draw one last breath and fire —
  // the morph home starts on the snap of the kick.
  beforeLeave(s) {
    settle(s);
    if (s.phase === "run") {
      return new Promise<void>((resolve) => {
        s.release = resolve;
        s.exitAt = Math.ceil(s.clock + 1e-6);
      });
    }
    if ((s.phase === "intro" || s.phase === "exit") && s.clock < SNAP - RELEASE_LEAD) {
      // Asked mid held shot, before its snap: that kick is the last one.
      s.phase = "exit";
      return new Promise<void>((resolve) => (s.release = resolve));
    }
    return Promise.resolve();
  },

  onLeave(s) {
    s.leaving = true;
    s.exitAt = Infinity;
    if (s.phase !== "exit") {
      // Interrupted (or never beat): relax to rest while morphing home, each wave
      // flying from where it is onto its own arc.
      s.phase = "relax";
    }
    // Nobody waits on an interrupted natural exit any more.
    settle(s);
  },

  // The woofer keeps playing for as long as it is on screen.
  busy: () => true,
});
