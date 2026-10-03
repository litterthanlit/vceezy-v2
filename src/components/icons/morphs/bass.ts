import { defineMorph } from "./types";

// Logo-space centre (viewBox 0 0 1341 595).
const CX = 667;
const CY = 281.5;

// 120 bpm groove, one bar = 2 s: boom · boom · boom · ba-boom.
const BAR_S = 2;
const GROOVE: readonly (readonly [number, number])[] = [
  [0, 1],
  [0.5, 0.72],
  [1, 1],
  [1.5, 0.68],
  [1.75, 0.92],
];
const HITS = 4; // remembered hits (older ones have fully decayed)

const WAVE_LIFE_S = 0.5;
const WAVE_REACH = 250; // extra radius a full-strength wave travels

const FIRE_GAP_S = 0.07; // ba-boom spacing of the final kick
// Angular half-extent of a shockwave half-ring (90° + 8° overlap, see bass.mjs).
const WAVE_ARC = (98 * Math.PI) / 180;
const TWIST = 1.3; // radians of swirl mid-transit
const BURST = 0.9; // radial pop per unit of spring overshoot

const CAP = 0;
const SURROUND = 1;
const WAVE = 2;
type Role = typeof CAP | typeof SURROUND | typeof WAVE;

interface State {
  hitT: Float64Array;
  hitA: Float64Array;
  hitN: number;
  /** Seconds (since enter) of the first beat; -1 until the shape has landed. */
  start: number;
  step: number;
  nextHit: number;
  waveT: Float64Array;
  waveA: Float64Array;
  slot: number;
  outerP: number;
  leaving: boolean;
  fire: boolean;
  t: number;
  /** Cone excursion this frame: +1 = pushed out on a hit, negative = sucked in. */
  x: number;
  /** Surround jiggle (elliptical wobble of the rubber) this frame. */
  jig: number;
  // per piece, set in piece() for point()/blend()
  role: Role;
  sign: number;
  r0: number;
  rc: number;
  thick: number;
  span: number;
  ax: number;
  ay: number;
  scale: number;
  wob: number;
  alpha: number;
  /** 0..1: how much a flying shockwave tapers toward its tips, like the logo's crescents. */
  tap: number;
  q: number;
  vc: number;
  vs: number;
}

/** Cone response to one kick τ seconds ago: hard attack, ringing decay. */
const kick = (tau: number) => (tau < 0 ? 0 : (1 - Math.exp(-tau / 0.008)) * Math.exp(-tau / 0.11) * Math.cos(26 * tau));

function addHit(s: State, t: number, a: number) {
  const j = s.hitN++ % HITS;
  s.hitT[j] = t;
  s.hitA[j] = a;
}

/**
 * Bass: a woofer on a 120 bpm groove. The cone draws back, punches out on
 * each kick and rings back past rest while the surround jiggles; every kick
 * tears a shockwave off the surround that blasts outward, flattens into a
 * logo-like crescent and thins away like ink.
 *
 * In: the inner crescents spiral into a point and the speaker bursts out of
 * it (spring overshoot = pop) while the outer crescents are swallowed by the
 * surround; the first kick lands with them. Out: the hold waits for the next
 * beat, and a last ba-boom fires the logo's waves back out of the speaker.
 */
export const bass = defineMorph<State>({
  spring: { stiffness: 210, damping: 17 },
  // the spiral point fuses into a seamless droplet before the speaker bursts out
  fx: { goo: 0.7 },
  stagger: 0.06,
  holdMs: 2300,

  init: () => ({
    hitT: new Float64Array(HITS).fill(-9),
    hitA: new Float64Array(HITS),
    hitN: 0,
    start: -1,
    step: 0,
    nextHit: Infinity,
    waveT: new Float64Array(2).fill(-9),
    waveA: new Float64Array(2),
    slot: 1,
    outerP: 0,
    leaving: false,
    fire: false,
    t: 0,
    x: 0,
    jig: 0,
    role: CAP,
    sign: 1,
    r0: 156,
    rc: 156,
    thick: 1,
    span: 1,
    ax: 1,
    ay: 1,
    scale: 1,
    wob: 0,
    alpha: 1,
    tap: 0,
    q: 0,
    vc: 1,
    vs: 0,
  }),

  frame(s, t) {
    s.t = t;
    // First beat lands with the outer ring.
    if (s.start < 0 && !s.leaving && (s.outerP > 0.88 || t > 1.4)) {
      s.start = t;
      s.step = 0;
      s.nextHit = t;
    }
    while (!s.leaving && t >= s.nextHit) {
      const a = GROOVE[s.step % GROOVE.length][1];
      addHit(s, s.nextHit, a);
      s.waveT[s.slot] = s.nextHit;
      s.waveA[s.slot] = a;
      s.slot ^= 1;
      s.step++;
      const bar = Math.floor(s.step / GROOVE.length);
      s.nextHit = s.start + bar * BAR_S + GROOVE[s.step % GROOVE.length][0];
    }
    // Leaving: a last ba-boom fires both shockwaves, and they become the logo.
    if (s.fire) {
      s.fire = false;
      addHit(s, t, 1.1);
      addHit(s, t + FIRE_GAP_S, 0.6);
      s.waveT[1] = t;
      s.waveT[0] = t + FIRE_GAP_S;
      s.waveA[0] = s.waveA[1] = 1;
    }
    let x = 0;
    let jig = 0;
    for (let j = 0; j < HITS; j++) {
      const tau = t - s.hitT[j];
      x += s.hitA[j] * kick(tau);
      if (tau >= 0) jig += s.hitA[j] * Math.exp(-tau / 0.18) * Math.sin(44 * tau);
    }
    // Anticipation: the cone draws back just before each hit.
    if (!s.leaving && s.start >= 0) x -= 0.4 * Math.exp(-(s.nextHit - t) / 0.05);
    s.x = x;
    s.jig = jig;
  },

  piece(s, f) {
    const m = f.piece.meta;
    const role: Role = m?.role === "wave" ? WAVE : m?.role === "surround" ? SURROUND : CAP;
    s.role = role;
    if (f.i === 0) {
      s.outerP = f.p;
      // Hovered back in while leaving: pick the groove up again once landed.
      if (s.leaving && !f.leaving) {
        s.leaving = false;
        s.start = -1;
      }
    }
    const x = s.x * f.amt;
    const punch = 1 + 0.09 * x;

    s.sign = m?.side === 180 ? -1 : 1;
    s.r0 = (m?.r as number) ?? 156;
    s.ax = punch;
    s.ay = punch;
    s.span = 1;
    s.alpha = 1;
    s.tap = 0;
    s.scale = punch * (1 + 0.36 * x);
    // Surround: inner edge follows the cone, outer edge stays put.
    const surroundR = s.r0 * (1 + 0.1 * x);
    const surroundThick = Math.max(0.4, 1 - 0.32 * x);
    s.rc = surroundR;
    s.thick = surroundThick;
    s.wob = role === CAP ? 0 : 0.06 * s.jig * f.amt;

    if (role === WAVE) {
      const slot = (m?.slot as number) ?? 0;
      const age = s.t - s.waveT[slot];
      if (age >= 0 && age < WAVE_LIFE_S) {
        const a = s.waveA[slot];
        const life = age / WAVE_LIFE_S;
        const e = 1 - Math.exp(-age / 0.13);
        const open = 1 - Math.exp(-age / 0.07);
        s.rc = surroundR + WAVE_REACH * (0.55 + 0.45 * a) * e;
        // Ink, not grey: the wave thins away to nothing as it travels.
        s.thick = surroundThick * (1 - life) ** 1.1;
        s.span = 1 - 0.5 * open;
        // Squeezing the arc shortens its taper, so give flying waves the
        // logo's long taper or their tips read as chopped off.
        s.tap = open;
        // Flatten as they spread, like the logo's own arcs — and stay inside the viewBox.
        s.ax = punch * (1 + 0.45 * e);
        s.ay = punch * (1 - 0.22 * e);
        s.alpha = life < 0.75 ? 1 : (1 - life) / 0.25;
        s.wob = 0;
      } else {
        // Hidden inside the surround, waiting for the next kick. Thin, so the
        // outer crescents look swallowed as they land.
        s.thick = surroundThick * 0.35;
      }
    }

    // Transit in: the inner crescents spiral into a point and burst out as
    // the speaker while the outer ones are swallowed by the surround. Out:
    // the dust cap unscrews into the inner pair and the speaker fires the
    // logo's waves straight back out.
    const q = f.amt;
    const w = role === WAVE || (f.leaving && role === SURROUND) ? 0 : Math.sin(Math.PI * q);
    const phi = role === CAP ? (f.leaving ? -TWIST : TWIST) * w : 0;
    const implode = f.leaving ? 0 : role === CAP ? 0.85 : 0.65;
    const k = (1 - implode * w * w) * (f.p > 1 ? 1 + BURST * (f.p - 1) : 1);
    s.q = q;
    s.vc = Math.cos(phi) * k;
    s.vs = Math.sin(phi) * k;
  },

  point(s, _f, x, y, _k, out) {
    const dx = x - CX;
    const dy = y - CY;
    if (s.role === CAP) {
      out[0] = CX + dx * s.scale;
      out[1] = CY + dy * s.scale;
      return;
    }
    // Polar remap in the half's own frame (u points away from the centre line).
    const u = dx * s.sign;
    const r = Math.sqrt(u * u + dy * dy);
    const a0 = Math.atan2(dy, u);
    const tn = Math.min(1, Math.abs(a0) / WAVE_ARC);
    const thick = s.thick * (1 - s.tap * tn * tn);
    const a = a0 * s.span;
    const rr = (s.rc + (r - s.r0) * thick) * (1 + s.wob * Math.cos(2 * a));
    out[0] = CX + Math.cos(a) * rr * s.ax * s.sign;
    out[1] = CY + Math.sin(a) * rr * s.ay;
  },

  blend(s, _f, lx, ly, tx, ty, _k, out) {
    const dx = lx + (tx - lx) * s.q - CX;
    const dy = ly + (ty - ly) * s.q - CY;
    out[0] = CX + dx * s.vc - dy * s.vs;
    out[1] = CY + dx * s.vs + dy * s.vc;
  },

  opacity(s, f) {
    return 1 - f.amt * (1 - s.alpha);
  },

  // Natural end: hold until the next beat so the last kick launches the logo.
  beforeLeave: (s) =>
    new Promise<void>((resolve) => {
      const wait = s.start < 0 ? 0 : (s.nextHit - s.t) * 1000 - 4;
      setTimeout(resolve, Math.max(0, wait));
    }),
  onLeave(s) {
    s.leaving = true;
    s.fire = true;
  },
});
