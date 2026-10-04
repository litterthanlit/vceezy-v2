/**
 * BASS — "Kick drum".
 *
 * A kick drum in 3/4 view, drawn with the logo's brush: the shell is ONE
 * swelled stroke ⊂ (back hoop + both rails, tips tucked under the front
 * hoop), the resonant head is a heavy brush ellipse, two spurs plant it, a
 * felt beater waits at the batter side, and two boom waves leave the front
 * head. Reads as "bass drum" frozen — the beater and the spurs say drum, the
 * waves say boom — and stays legible at 90px.
 *
 * Piece mapping (logo order L0,R0,L1,R1,L2,R2,L3,R3):
 *   L0 -> beater        (dives into the pedal, springs up as the beater)
 *   R0 -> outer wave    (the logo's right waves never stop being waves)
 *   L1 -> shell ⊂
 *   R1 -> inner wave
 *   L2 -> near spur     (sprouts from the hoop)
 *   R2 -> front hoop, right half
 *   L3 -> front hoop, left half
 *   R3 -> far spur      (sprouts from the hoop)
 *
 * Self-contained: only depends on the morph kit.
 */
import { brush, line, arc, swell, transform } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

// ---- geometry -------------------------------------------------------------

const G = {
  F: [812, 266], // front (resonant) head centre
  depth: 290, // distance back hoop -> front hoop
  RX: 112, // head ellipse (3/4 foreshortened)
  RY: 192,
  hoopW: 54,
  railW: 40,
  railInset: 8, // rails (and the back hoop) sit a touch inside the front hoop: it overhangs the shell, and the back reads further away
  shellW: 58, // back-hoop swell
  spurW: 34,
  spurs: [
    [122, [648, 568]], // [attach angle on the front ellipse, foot]
    [58, [982, 568]],
  ],
  ballR: 52,
  shaftW: 24,
  beaterGap: 14,
  beaterRest: -12, // the beater rests drawn back, ready to strike
  pivotDrop: 290,
  pivotLean: -30,
  waveC: [861, 266],
  waves: [
    { r: 150, w: 44, span: 50 },
    { r: 230, w: 50, span: 46 },
  ],
  floor: 568,
};

const B = [G.F[0] - G.depth, G.F[1]];
const BALL0 = [B[0] - G.RX - G.shellW / 2 - G.beaterGap - G.ballR, G.F[1] + 6];
const PIVOT = [BALL0[0] + G.pivotLean, BALL0[1] + G.pivotDrop];
const rad = (d) => (d * Math.PI) / 180;
const spurBase = ([a], rx = G.RX) => [G.F[0] + (rx - 4) * Math.cos(rad(a)), G.F[1] + (G.RY - 4) * Math.sin(rad(a))];

// ---- small helpers ----------------------------------------------------------

const ellArc = (c, rx, ry, a0, a1, steps = 180) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = rad(a0 + ((a1 - a0) * i) / steps);
    return [c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)];
  });
const plateau = (max, tau, pow = 0.55) => (s) => max * Math.min(1, s / tau, (1 - s) / tau) ** pow;
const lopsided = (max, peak, p0, p1) => (s) =>
  s <= peak ? max * Math.sin((Math.PI / 2) * (s / peak)) ** p0 : max * Math.sin((Math.PI / 2) * ((1 - s) / (1 - peak))) ** p1;
const rot = (p, o, deg) => transform([p], { origin: o, rotate: deg })[0];
const move = (p, opts) => ({ ...p, outline: transform(p.outline, opts), origin: transform([p.origin], opts)[0] });

/** Straight beater: brush-tapered shaft from p0 swelling into a round felt ball (radius rb) at p1. */
function mallet(p0, p1, rb, shaftW, taper = 0.3) {
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const u = [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L];
  const tot = L + rb;
  return brush(line(p0, [p1[0] + u[0] * rb, p1[1] + u[1] * rb], 700), (s) => {
    const d = s * tot;
    const shaft = d < L ? shaftW * Math.sin((Math.PI / 2) * Math.min(1, d / (tot * taper))) ** 0.7 : 0;
    const db = d - L;
    return Math.max(shaft, Math.abs(db) < rb ? 2 * Math.sqrt(rb * rb - db * db) : 0);
  });
}

// ---- the drum -----------------------------------------------------------------

/**
 * m = hold-motion state:
 *   beater (deg swing around the pivot, + = toward the head), head (front
 *   head bulge, fraction of RX), jump, tilt, squash (Y), stretch (X), wave
 *   (px the waves travel out), waveS (wave radius scale), waveW (wave weight).
 */
function kick(m = {}) {
  const { F, RX, RY } = G;
  const rx = RX * (1 + (m.head ?? 0));

  // Shell ⊂: constant-width rails, swelling round the back hoop, tips hidden under the front hoop.
  const ry = RY - G.railInset;
  const railLen = G.depth - 4;
  const arcLen = Math.PI * Math.sqrt((RX * RX + ry * ry) / 2);
  const total = 2 * railLen + arcLen;
  const shell = brush(
    [
      ...line([F[0] - 4, B[1] - ry], [B[0], B[1] - ry], 80).slice(0, -1),
      ...ellArc(B, RX, ry, 270, 90, 220).slice(0, -1),
      ...line([B[0], B[1] + ry], [F[0] - 4, B[1] + ry], 80),
    ],
    (s) => {
      const d = s * total;
      const e = Math.min(d, total - d);
      if (e < railLen) return G.railW * Math.min(1, e / 60) ** 0.55;
      return G.railW + (G.shellW - G.railW) * Math.sin((Math.PI * (d - railLen)) / arcLen) ** 0.9;
    }
  );
  const hoop = (side) => brush(ellArc(F, rx, RY, side - 110, side + 110, 180), plateau(G.hoopW, 0.06));
  const spur = (sp) => {
    const to = sp[1];
    return brush(line(spurBase(sp, rx), [F[0] + (to[0] - F[0]) * (1 + (m.head ?? 0) * 0.5), to[1]], 80), lopsided(G.spurW, 0.16, 0.6, 0.85));
  };
  const ball = rot(BALL0, PIVOT, (m.beater ?? 0) + G.beaterRest);
  const wc = G.waveC;
  const wave = ({ r, w, span }, k) => {
    const s = m.waveS ?? 1;
    const c = [wc[0] + (m.wave ?? 0) * (1 + k * 0.5), wc[1]];
    return brush(arc(c, r * s * (1 + k * 0.1 * (s - 1)), -span, span, 140), swell(w * (m.waveW ?? 1), 0, 0.6));
  };

  const P = new Array(8);
  P[0] = { outline: mallet(PIVOT, ball, G.ballR, G.shaftW), origin: PIVOT, meta: { role: "beater", pivot: PIVOT } };
  P[1] = { outline: wave(G.waves[1], 1), origin: wc, meta: { role: "wave", slot: 1 } };
  P[2] = { outline: shell, origin: F, meta: { role: "shell" } };
  P[3] = { outline: wave(G.waves[0], 0), origin: wc, meta: { role: "wave", slot: 0 } };
  P[4] = { outline: spur(G.spurs[0]), origin: F, meta: { role: "spur" } };
  P[5] = { outline: hoop(0), origin: F, meta: { role: "hoop", side: 0 } };
  P[6] = { outline: hoop(180), origin: F, meta: { role: "hoop", side: 180 } };
  P[7] = { outline: spur(G.spurs[1]), origin: F, meta: { role: "spur" } };

  // The drum body jumps / tilts / squash-stretches about its footprint; beater and waves keep their own motion.
  const body = { origin: [(B[0] + F[0]) / 2, G.floor], rotate: m.tilt ?? 0, scaleY: m.squash ?? 1, scaleX: m.stretch ?? 1, dy: -(m.jump ?? 0) };
  for (const i of [2, 4, 5, 6, 7]) P[i] = move(P[i], body);
  return P;
}

// ---- transit: the logo folds into the drum, then the legs and beater spring out ----

const centroid = (pts) => pts.reduce((a, [x, y]) => [a[0] + x / pts.length, a[1] + y / pts.length], [0, 0]);
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
const outBack = (t, k) => 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2;
// [start, end, sprout base | null] per logo piece
const TIMING = [
  [0.3, 1.0, PIVOT], // L0 -> beater
  [0.0, 0.7, null], // R0 -> outer wave
  [0.0, 0.8, null], // L1 -> shell
  [0.0, 0.65, null], // R1 -> inner wave
  [0.25, 1.0, spurBase(G.spurs[0])], // L2 -> near spur
  [0.05, 0.8, null], // R2 -> hoop right
  [0.05, 0.8, null], // L3 -> hoop left
  [0.25, 1.0, spurBase(G.spurs[1])], // R3 -> far spur
];
function transit(p, a, b, i) {
  const [s, e, base] = TIMING[i];
  const q = clamp((p - s) / (e - s));
  if (!base) {
    const t = ease(q);
    return a.map(([x, y], k) => [x + (b[k][0] - x) * t, y + (b[k][1] - y) * t]);
  }
  // Sprout: the crescent streaks to its root shrinking to a spark, then shoots out (with overshoot) as the new part.
  const ca = centroid(a);
  const MIN = 0.06;
  if (q < 0.5) {
    const t = ease(q / 0.5);
    const c = [ca[0] + (base[0] - ca[0]) * t, ca[1] + (base[1] - ca[1]) * t];
    const sc = 1 - (1 - MIN) * Math.sin((Math.PI / 2) * Math.min(1, (q / 0.5) * 1.15)) ** 0.8;
    return a.map(([x, y]) => [c[0] + (x - ca[0]) * sc, c[1] + (y - ca[1]) * sc]);
  }
  const t = (q - 0.5) / 0.5;
  const sc = MIN + (1 - MIN) * outBack(t, 1.5);
  const mix = ease(Math.min(1, t * 3.5));
  return a.map(([x, y], k) => {
    const lx = (x - ca[0]) * (1 - mix) + (b[k][0] - base[0]) * mix;
    const ly = (y - ca[1]) * (1 - mix) + (b[k][1] - base[1]) * mix;
    return [base[0] + lx * sc, base[1] + ly * sc];
  });
}

// ---- hold motion keyframes -----------------------------------------------------

export const POSES = {
  rest: {},
  // anticipation: beater hauled back, drum crouches, the waves are sucked into the head
  windup: { beater: -30, squash: 0.93, stretch: 0.96, tilt: 1, wave: -55, waveS: 0.72, waveW: 0.22 },
  // impact: beater buries into the batter head, front head balloons, the drum leaps and the boom blasts out
  kick: { beater: 19, head: 0.45, jump: 26, tilt: -4, stretch: 1.1, squash: 0.97, wave: 70, waveS: 1.2, waveW: 1.15 },
  // landing: drum slams down and squashes, head sucks back, beater bounces off, waves thin out as they travel
  rebound: { beater: -2, head: -0.12, squash: 0.9, stretch: 1.06, wave: 90, waveS: 1.3, waveW: 0.6 },
};

export default {
  pieces: () => kick(),
  transit,
  poses: () => [
    { label: "rest", pieces: kick(POSES.rest) },
    { label: "wind-up", pieces: kick(POSES.windup) },
    { label: "KICK", pieces: kick(POSES.kick) },
    { label: "rebound", pieces: kick(POSES.rebound) },
  ],
};
