/**
 * BASS hybrid h5: "Subwoofer firing an 808 wave".
 *
 * The 3/4 woofer from the perspective finalist (heavy ")" rim + thin "(" rim,
 * sunk dust cap, ferrite can and back plate, all from one small orthographic
 * model) fires ONE huge, slow sine: an 808. The speaker gives the instant read;
 * the giant wave says sub-bass.
 *
 * The wave is ONE pure-sine brush stroke (core.mjs chirp2): pointed tips like
 * the logo's crescents, a chirp (every half-cycle longer than the last: the
 * 808's pitch glide) and an envelope that grows outward like the logo's own
 * arcs (so it never reads as a tail tapering off a body). It is built whole,
 * width-limited by its own bend (no folded inner edge at any state), then cut
 * into three pieces at the zero crossings with shared seam vertices, so frozen
 * it reads as one continuous wave leaving the cone.
 *
 * Everything is a function of one state, so the runtime drives it per frame
 * (never by tweening pose outlines):
 *   push, grow, recoil   woofer: cone excursion, driver scale, axial recoil
 *   phi                  wave phase in half-cycles; only ever increases (the
 *                        wave streams OUT of the cone), +2 per beat, mostly
 *                        during kick -> glide: the launch
 *   amp                  wave height multiplier
 *   h0, ratio            first half-length and growth per half-cycle (glide)
 *   wmul                 stroke weight multiplier
 *   lean                 crest lean toward +x (thrown forward on the kick)
 * stateAt(t) is the beat timeline: rest -> inhale -> KICK -> 808 glide -> rest.
 *
 * Depends on ./core.mjs (chirp2, helpers) and ./src/perspective.mjs (the
 * woofer build, copied from the round-1 finalist).
 */
import { CX, CY, buildWoofer, PLOOK, chirp2 as chirp, bounds, makeView, clamp01, lerp, smooth } from "./core.mjs";

export const LOOK = {
  R: 205,
  alpha: 50,
  roll: 0,
  lipGap: 34, // space from the heavy rim to the wave's first tip
  // growing outward (like the logo's own arcs), so it never reads as a tail tapering off a body
  wave: { n: 3, h0: 168, ratio: 1.23, amps: [156, 125, 134], wc: [54, 68, 74], base: 0.72, fat: 0, lean: 0, tipIn: 0.55, tipOut: 0.6, tipPow: 1, power: 1, attack: 0.55, atkLen: 1.4, release: 0.55, relLen: 0.8, kr: 0.62 },
};

export const REST = { push: 0, grow: 1, recoil: 0, phi: 0, amp: 1, h0: 1, ratio: LOOK.wave.ratio, wmul: 1, lean: 0 };

function raw(state = {}, look = LOOK) {
  const s = { ...REST, ...state };
  const wl = { ...PLOOK, R: look.R, alpha: look.alpha, roll: look.roll };
  const w = buildWoofer({ push: s.push, grow: s.grow, recoil: s.recoil }, [0, 0], wl);
  // the source rides the heavy rim's front face on the axis
  const lip = w.lipHeavy.filter(([, y]) => Math.abs(y) < 30);
  const xs = Math.max(...lip.map((p) => p[0])) + look.lipGap;
  const W = look.wave;
  const wv = chirp({
    ...W,
    xs,
    ay: 0,
    phi: s.phi,
    h0: W.h0 * s.h0,
    ratio: s.ratio,
    amps: W.amps.map((a) => a * s.amp),
    wc: W.wc.map((c) => c * s.wmul),
    lean: s.lean,
  });
  return { plate: w.plate, fer: w.fer, lipThin: w.lipThin, lipHeavy: w.lipHeavy, cap: w.cap, w0: wv.parts[0], w1: wv.parts[1], w2: wv.parts[2] };
}

/** Rest placement: bounding box centred on the logo centre. */
const restB = bounds(Object.values(raw({})));
export const OFFSET = [CX - (restB.x0 + restB.x1) / 2, CY - (restB.y0 + restB.y1) / 2];

export function build(state = {}, look = LOOK) {
  const parts = raw(state, look);
  for (const k of Object.keys(parts)) parts[k] = parts[k].map(([x, y]) => [x + OFFSET[0], y + OFFSET[1]]);
  return parts;
}

/**
 * Logo order [L0, R0, L1, R1, L2, R2, L3, R3]. Left to right order is kept on
 * both sides, so nothing crosses: the left nest "((((" turns in 3D into the
 * woofer (L0 plate, L1 ferrite, L2 thin rim, L3 cap); the right nest "))))"
 * hands its innermost R3 to the heavy rim, and R2, R1, R0 (small to large)
 * tip over a quarter-turn into the wave's half-cycles (short to long).
 */
export const ORDER = ["plate", "w2", "fer", "w1", "lipThin", "w0", "cap", "lipHeavy"];

export function pieces(state = {}) {
  const parts = build(state);
  const origin = [OFFSET[0], OFFSET[1]];
  return ORDER.map((k) => ({ outline: parts[k], origin, meta: { role: k } }));
}

// ---- hold motion -------------------------------------------------------------------
export const POSES = {
  rest: {},
  // anticipation: cone sucked in, the wave drawn back taut toward the cone
  inhale: { push: -0.35, grow: 0.96, recoil: 0.05, phi: 0.2, amp: 0.55, h0: 0.82, ratio: 1.2, wmul: 0.84, lean: -0.22 },
  // the hit: cone punches out, driver swells and kicks back; the wave is thrown out tall and fat, crests leaning forward
  kick: { push: 0.9, grow: 1.07, recoil: -0.12, phi: 1.0, amp: 1.12, h0: 1.28, ratio: 1.08, wmul: 1.1, lean: 0.08 },
  // the 808 glide: pitch drops, the wavelength keeps stretching out toward the edge while the level decays
  glide: { push: -0.1, grow: 0.99, recoil: 0.02, phi: 1.9, amp: 0.86, h0: 0.86, ratio: 1.38, wmul: 0.94, lean: 0.12 },
};

/** One beat, for previews and as the runtime's timeline: t in beats; phi gains 2 (one full cycle) per beat. */
const KEYS = [
  [0, POSES.rest],
  [0.18, POSES.inhale],
  [0.28, POSES.kick],
  [0.58, POSES.glide],
  [1, { phi: 2 }],
];
export function stateAt(t) {
  const beat = Math.floor(t);
  const u = t - beat;
  let i = 0;
  while (i < KEYS.length - 2 && u >= KEYS[i + 1][0]) i++;
  const [t0, s0] = KEYS[i];
  const [t1, s1] = KEYS[i + 1];
  const e = smooth((u - t0) / (t1 - t0));
  const out = {};
  for (const [k, d] of Object.entries(REST)) out[k] = lerp(s0[k] ?? d, s1[k] ?? d, e);
  out.phi += 2 * beat;
  return out;
}

// ---- transit ------------------------------------------------------------------------
// Two motions at once, nothing crossing the middle:
//  * the woofer: the left nest (plus R3) is a stack of layers on the speaker
//    axis. Each piece is interpolated FLAT in speaker space (logo crescent ->
//    its part un-projected onto its own depth plane) while the view turns
//    face-on -> 3/4 and slides left, so the rim swings round in 3D and the
//    magnet drops in behind it (the perspective finalist's turn).
//  * the wave: R2, R1, R0 each tip over a quarter-turn about their own centre
//    (a ")" turned -90 deg is a crest, +90 deg a trough) while they slide out
//    along the axis and fuse, end to end, into the one sine.
// p is clamped to [0, 1]: a spring overshoot past 1 holds the shape.
const V1 = makeView({ alpha: LOOK.alpha, roll: LOOK.roll, scale: LOOK.R, centre: OFFSET });
const DEPTH = { lipHeavy: 0, lipThin: 0, cap: PLOOK.cap.z, fer: -0.52, plate: -0.8 };
const DELAY = { lipHeavy: 0, lipThin: 0.1, cap: 0.05, fer: 0.16, plate: 0.22 };
const DEPTH_DELAY = { lipHeavy: 0.06, lipThin: 0.08, cap: 0.14, fer: 0.2, plate: 0.26 };
const WINDOW = 0.7;
/** Turn curve: g(0)=0, g'(0)=1.4, peak ~1.18 at p=0.65, g(1)=1, g'(1)=0. */
const turn = (p) => 1 + (1 - p) ** 2 * (-1 - 0.6 * p + 6.8 * p * p);
const ease = (q) => 0.35 * clamp01(q) + 0.65 * smooth(q);
const centroid = (pts) => pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]);

// wave pieces: quarter-turn direction (screen degrees, + = clockwise) and stagger
const TIP = { w0: { rot: -90, turnAt: 0.16 }, w1: { rot: 90, turnAt: 0.24 }, w2: { rot: -90, turnAt: 0.3 } };
const shiftCache = new Map();
function reindex(i, logoPts, targetPts, rot) {
  if (!shiftCache.has(i)) {
    const a = (rot * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const lc = centroid(logoPts);
    const tc = centroid(targetPts);
    const lr = logoPts.map(([x, y]) => [(x - lc[0]) * c - (y - lc[1]) * s, (x - lc[0]) * s + (y - lc[1]) * c]);
    const tl = targetPts.map(([x, y]) => [x - tc[0], y - tc[1]]);
    let best = Infinity;
    let bs = 0;
    for (let sh = 0; sh < tl.length; sh++) {
      let sum = 0;
      for (let k = 0; k < tl.length; k++) {
        const t = tl[(k + sh) % tl.length];
        sum += (t[0] - lr[k][0]) ** 2 + (t[1] - lr[k][1]) ** 2;
      }
      if (sum < best) [best, bs] = [sum, sh];
    }
    shiftCache.set(i, bs);
  }
  const sh = shiftCache.get(i);
  return targetPts.map((_, k) => targetPts[(k + sh) % targetPts.length]);
}

export function transit(pIn, logoPts, targetPts, i) {
  const p = clamp01(pIn);
  if (p >= 1) return targetPts;
  if (p <= 0) return logoPts;
  const role = ORDER[i];
  if (TIP[role]) {
    // spread -> tip over -> fuse. The crescents first fan apart along the axis
    // (R2 travels furthest, R0 hardly at all, so they separate instead of
    // scissoring), contract a little while they turn so their sweeps never
    // meet, and only then blend into their half-cycles.
    const { rot, turnAt } = TIP[role];
    const T = reindex(i, logoPts, targetPts, rot);
    const q = p;
    const r = clamp01((q - turnAt) / (0.92 - turnAt));
    const spin = 1 + (1 - r) ** 2 * (-1 - 0.2 * r + 2.6 * r * r); // 0 -> ~1.06 -> 1, zero slope at the end
    const th = (rot * Math.PI * spin) / 180;
    const [c, s] = [Math.cos(th), Math.sin(th)];
    const lc = centroid(logoPts);
    const tc = centroid(T);
    const m = ease(q / 0.72); // same travel curve for every right-nest piece: they fan out like an accordion
    const k = 1 - 0.3 * Math.sin(Math.PI * clamp01(q * 1.1));
    const at = [lerp(lc[0], tc[0], m), lerp(lc[1], tc[1], m)];
    const rotPts = logoPts.map(([x, y]) => [at[0] + k * ((x - lc[0]) * c - (y - lc[1]) * s), at[1] + k * ((x - lc[0]) * s + (y - lc[1]) * c)]);
    const f = smooth((q - turnAt - 0.06) / (0.8 - turnAt - 0.06)); // shape blends once the turn is under way; fused into one wave by p = 0.8
    return rotPts.map((pt, j) => [lerp(pt[0], T[j][0], f), lerp(pt[1], T[j][1], f)]);
  }
  const g = turn(p);
  const c = ease(p);
  const v = makeView({ alpha: LOOK.alpha * g, roll: LOOK.roll * g, scale: LOOK.R, centre: [lerp(CX, OFFSET[0], c), lerp(CY, OFFSET[1], c)] });
  const q = (p - DELAY[role]) / WINDOW;
  const SPEED = { cap: 2.4, fer: 1.35, lipHeavy: 0.97 };
  const w = ease(q * (SPEED[role] ?? 1));
  const dz = ease(((p - DEPTH_DELAY[role]) / WINDOW) * 1.5);
  const z = DEPTH[role];
  const flat = logoPts.map(([x, y], k) => {
    const f1 = V1.unproject(targetPts[k], z);
    return [lerp((x - CX) / LOOK.R, f1[0], w), lerp((y - CY) / LOOK.R, f1[1], w)];
  });
  if (role === "cap") {
    // the innermost crescent closes into a dot while it travels, never a half-moon beside a bar
    const m = flat.reduce((a, f) => [a[0] + f[0] / flat.length, a[1] + f[1] / flat.length], [0, 0]);
    const k = 1 - 0.5 * Math.sin(Math.PI * clamp01(w));
    for (const f of flat) {
      f[0] = m[0] + (f[0] - m[0]) * k;
      f[1] = m[1] + (f[1] - m[1]) * k;
    }
  }
  return flat.map(([x, y]) => v.P([x, y, z * dz]));
}

export default {
  pieces: () => pieces(),
  poses: () => [
    { label: "rest", pieces: pieces(POSES.rest) },
    { label: "inhale", pieces: pieces(POSES.inhale) },
    { label: "KICK", pieces: pieces(POSES.kick) },
    { label: "808 glide", pieces: pieces(POSES.glide) },
  ],
  transit,
};
