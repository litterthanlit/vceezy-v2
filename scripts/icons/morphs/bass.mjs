import { CX, CY } from "../morph-kit.mjs";

/**
 * Bass: a woofer flanked by the logo's waves — (( ◉ )).
 *
 * The logo's four pairs of crescents each close in turn:
 *   L0 R0, L1 R1  stay crescents: the shockwaves the woofer fires. Deep brush
 *                 crescents with their own curvature, fattest when fired and
 *                 thinning as they fly (unlike the logo's arcs), so they read
 *                 as air leaving a driver rather than an echo of the mark.
 *   L2 R2         curl shut into the ROLL: one brush stroke round the cone (an
 *                 ensō), a needle on the lit upper-left swelling to a fat
 *                 shadow belly lower-right, its end needle slipping inside the
 *                 start needle. The two pieces join in a hidden overlap at the
 *                 shadow side.
 *   L3 R3         fuse into the DUST CAP: two overlapping half discs, nudged
 *                 toward the light.
 *
 * Everything here is the REST pose. The runtime behaviour
 * (src/components/icons/morphs/bass.ts) regenerates the live pose every frame
 * by mapping these rest points through the hold state (cone push, jolt, wave
 * conveyor phase, wave weight, light swing), and owns the transit. Every
 * number it needs rides along in each piece's `meta`, so the look is tuned
 * here only. The runtime mirrors the few formulas marked below (stroke
 * envelope, ring weight, conveyor lookup) to map points, and checks in
 * development that its mapping reproduces these outlines at rest.
 */

const C = [CX, CY];
const D = Math.PI / 180;
const polar = (r, deg, c = C) => [c[0] + r * Math.cos(deg * D), c[1] + r * Math.sin(deg * D)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lerp = (a, b, t) => a + (b - a) * t;

// ---- look ----------------------------------------------------------------

const RING = {
  R: 214, // outer edge radius (a true circle, except where the end needle slips inside)
  w: [14, 66], // brush weight: lit side → shadow side (cosine blend)
  light: 225, // light direction (deg, screen space): upper-left
  ov: 44, // the two needles overlap this many degrees at the lit side
  tipLen: 74, // needle taper length (deg)
  tipPow: 0.9,
  pass: 22, // the end needle runs this far inside the start needle...
  passLead: 40, // ...starting to slip inward this many degrees before the overlap
  hov: 14, // hidden overlap of the two pieces at the shadow side (deg)
  htaper: 8, // ...over which each piece fades out under the other
};

/** Dust cap radius, how far it sits toward the light (× half the roll's weight range), chord overlap (deg). */
const CAP = { r: 58, shift: 0.55, ov: 10 };

/**
 * The shockwave conveyor: a wave's look by age. Born at the roll (age 0, zero
 * width), it swells into the inner slot (0.25), flies to the outer slot (0.75),
 * is flung far out and thins away (1). The rest pose holds one wave in each
 * slot. The flung tail runs well past the outer slot (the viewBox has room),
 * so a departing wave is seen flying off rather than blinking out.
 */
const WAVE = {
  age: [0, 0.25, 0.75, 0.9, 1],
  X: [262, 304, 380, 470, 560], // apex distance from the driver centre
  rho: [236, 178, 214, 250, 280], // own radius of curvature: deep crescents, flattening as they fly
  a: [34, 58, 54, 46, 38], // half-span on its own circle (deg)
  T: [0, 58, 42, 30, 0], // belly weight: fat when fired, thin as it flies
  pow: 0.75, // belly profile exponent (needle tips)
  // presence window: a wave only has width between ages fade[0] (+fade[1]) and fade[2] (−fade[3]),
  // so the conveyor's wrap from age 1 back to 0 has zero area and is invisible
  fade: [0.02, 0.1, 0.97, 0.12],
  born: 0.4, // span fraction while being born / dissipating
  rest: [0.25, 0.75], // inner (L1/R1), outer (L0/R0)
};

/**
 * The logo's own L2/R2 crescent as a half ellipse (measured): apex 326 from
 * the centre, semi-axes 224 × 113, half-span 90°, belly 87 (profile pow 0.7).
 * The transit starts the roll from this shape and rounds it out into the ring;
 * `reach` is how far (deg) the closing tips overshoot their mark.
 */
const PROTO = { X: 326, rx: 224, ry: 113, h: 90, W: 87, pow: 0.7, reach: 14 };

// ---- geometry -----------------------------------------------------------------

const ringW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;
const prof = (s, pow) => Math.sin(Math.PI * clamp01(s)) ** pow;

/** Brush crescent facing `side` (0 right, 180 left): outer edge a circle of radius rho, apex X from C. */
function crescent({ X, rho, a, T }, side, pow, steps = 90) {
  const k = polar(X - rho, side);
  T = Math.max(T, 0.2);
  const pts = [];
  for (let i = 0; i <= steps; i++) pts.push(polar(rho, side - a + (2 * a * i) / steps, k));
  for (let i = steps - 1; i >= 1; i--) {
    const s = i / steps;
    pts.push(polar(rho - T * prof(s, pow), side - a + 2 * a * s, k));
  }
  return pts;
}

/** The ensō stroke runs S → E = S + 360 + ov; M is the shadow side where the two pieces join. */
const stroke = (rg) => ({ S: rg.light - rg.ov / 2, E: rg.light + 360 + rg.ov / 2, M: rg.light + 180 });

/** "head" = S → M+hov (lit needle, over the top, into the shadow belly); "tail" = M−hov → E. */
function pieceSpan(part, rg) {
  const { S, E, M } = stroke(rg);
  return part === "head" ? [S, M + rg.hov] : [M - rg.hov, E];
}

/** Per-angle stroke envelope (0..1) and outer radius. The runtime mirrors this to map rest points. */
function strokeAt(a, part, rg) {
  const { S, E, M } = stroke(rg);
  const needle = (d) => Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, d) / rg.tipLen)) ** rg.tipPow;
  let env = Math.min(needle(a - S), needle(E - a));
  const hidden = part === "head" ? M + rg.hov - a : a - (M - rg.hov);
  env = Math.min(env, Math.min(1, Math.max(0, hidden) / rg.htaper) ** 0.5);
  const passStart = E - rg.ov - rg.passLead;
  const ro = rg.R - rg.pass * smooth((a - passStart) / (rg.ov + rg.passLead * 0.6));
  return { env, ro };
}

function rollPiece(part, rg, steps = 520) {
  const [a0, a1] = pieceSpan(part, rg);
  const out = [];
  const inn = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const { env, ro } = strokeAt(a, part, rg);
    out.push(polar(ro, a));
    inn.push(polar(ro - ringW(a, rg.light, rg.w) * env, a));
  }
  return [...out, ...inn.reverse()];
}

/** Cap centre: nudged toward the light by a share of the roll's weight range. */
const capCentre = () => polar(((RING.w[1] - RING.w[0]) / 2) * CAP.shift, RING.light);

/** Cap half: a half disc running ov° past the vertical (its chord hides under the other half). */
function capHalf(side, c, n = 200) {
  const a0 = side < 0 ? 90 - CAP.ov : -90 - CAP.ov;
  const a1 = side < 0 ? 270 + CAP.ov : 90 + CAP.ov;
  return Array.from({ length: n + 1 }, (_, i) => polar(CAP.r, a0 + ((a1 - a0) * i) / n, c));
}

/** Catmull-Rom style tangent of the conveyor table at knot j. */
function slope(A, V, j) {
  const n = A.length - 1;
  return (V[Math.min(n, j + 1)] - V[Math.max(0, j - 1)]) / (A[Math.min(n, j + 1)] - A[Math.max(0, j - 1)]);
}

/** Cubic Hermite through the conveyor table (the runtime mirrors it). */
function hermite(A, V, i, u) {
  const h = A[i + 1] - A[i];
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * V[i] + (u3 - 2 * u2 + u) * h * slope(A, V, i) + (-2 * u3 + 3 * u2) * V[i + 1] + (u3 - u2) * h * slope(A, V, i + 1);
}
const presence = (x) => smooth((x - WAVE.fade[0]) / WAVE.fade[1]) * smooth((WAVE.fade[2] - x) / WAVE.fade[3]);

/** A wave's crescent at conveyor age `age`. */
function waveAt(age) {
  const A = WAVE.age;
  const x = clamp01(age);
  let i = 0;
  while (i < A.length - 2 && x > A[i + 1]) i++;
  const u = (x - A[i]) / (A[i + 1] - A[i]);
  const pr = presence(x);
  // belly: swells after birth, thins (accelerating) on the last stretch
  const e = i === A.length - 2 ? u * u : smooth(u);
  return {
    X: hermite(A, WAVE.X, i, u),
    rho: hermite(A, WAVE.rho, i, u),
    a: hermite(A, WAVE.a, i, u) * (WAVE.born + (1 - WAVE.born) * pr),
    T: lerp(WAVE.T[i], WAVE.T[i + 1], e) * pr,
  };
}

// ---- pieces ------------------------------------------------------------------------

export default function bass() {
  const { age, X, rho, a, T, pow, fade, born } = WAVE;
  const waveMeta = { age, X, rho, a, T, pow, fade, born };
  const wave = (slot, side) => ({
    outline: crescent(waveAt(WAVE.rest[slot]), side, pow),
    origin: C,
    meta: { role: "wave", side, restAge: WAVE.rest[slot], ...waveMeta },
  });

  const { R, w, light, ov, tipLen, tipPow, pass, passLead, hov, htaper } = RING;
  const ringMeta = { R, w, light, ov, tipLen, tipPow, pass, passLead, hov, htaper };
  const protoMeta = [PROTO.X, PROTO.rx, PROTO.ry, PROTO.h, PROTO.W, PROTO.pow, PROTO.reach];
  // `side` is where the logo crescent this piece grows from sits (L2 left, R2 right).
  const roll = (part, side) => ({
    outline: rollPiece(part, RING),
    origin: C,
    meta: { role: "roll", part, side, span: pieceSpan(part, RING), proto: protoMeta, ...ringMeta },
  });

  const cc = capCentre();
  const cap = (side) => ({
    outline: capHalf(side, cc),
    origin: cc,
    meta: { role: "cap", side, shift: CAP.shift, w, light },
  });

  return [
    wave(1, 180), // L0 — the outer wave
    wave(1, 0), // R0
    wave(0, 180), // L1 — the inner wave
    wave(0, 0), // R1
    roll("tail", 180), // L2 → lower-left (ends in the inner needle)
    roll("head", 0), // R2 → upper-right (starts with the outer needle)
    cap(-1), // L3
    cap(1), // R3
  ];
}
