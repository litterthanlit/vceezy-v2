// 808 sub-wave — BASS as one huge, slow cycle of a sine: the lowest note
// there is, filling the whole width.
//
// The logo's two nests of crescents turn on their side. The left nest
// (L0..L3) becomes the crest — four nested arches, outermost on top — and the
// right nest (R0..R3) the trough. Each strand of the crest hands over to a
// strand of the trough at a pinch on the axis (outer crest → inner trough,
// like one ribbon of four strands), so eight logo crescents draw one grooved
// sub wave whose tips fan out like brush bristles at both ends.
//
// 808 decay: the trough is shallower and longer than the crest — the pitch
// drops and the level falls as it rings out.
import { CX, CY, brush, swell, smooth, lerp } from "./lib.mjs";
import { logoOutlines } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

export const BASE = {
  a: 236, // crest half-span (centre strand)
  b: 296, // trough half-span — longer: the pitch glides down
  H1: 166, // crest height (centre strand)
  H2: 110, // trough depth — shallower: the level decays
  gap: 70, // strand spacing on the axis
  kH: 0.95, // vertical spacing / horizontal spacing
  W: [53, 46, 40, 33], // strand weight, outer → inner (logo-like: outer heaviest)
  power: 0.6, // swell profile
  fade: 0.84, // trough weight ÷ crest weight — <1: the level bleeds away as it rings out
  sigma: 0.86, // slope every strand shares where crest hands over to trough (one ribbon)
  edge: 1.5708, // end slope at the outer tips (π/2 = a pure sine)
  dy: 39, // drop the axis so the asymmetric wave sits optically centred
  skew: 0, // lean every peak toward +x (motion)
  polarity: 1, // -1 flips the wave (crest ↔ trough): the cone pulling back
  x0: 0,
};

/**
 * Arch from x0 to x1 on the axis ay, peak H (positive = up), built from two
 * Hermite halves so each end's slope is set independently: mL / mR are the
 * end slopes in "sine units" (π/2 ≈ a pure half-sine). `peak` is where the
 * crest sits as a fraction of the span (0.5 = centred).
 */
export function arch(x0, x1, H, w, ay, power, { mL = Math.PI / 2, mR = Math.PI / 2, peak = 0.5 } = {}, steps = 200) {
  const xp = x0 + (x1 - x0) * peak;
  const G = (u, m) => -2 * u ** 3 + 3 * u ** 2 + m * (u ** 3 - 2 * u ** 2 + u);
  const c = [];
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    if (t <= peak) {
      const u = t / peak;
      c.push([x0 + (xp - x0) * u, ay - H * G(u, mL)]);
    } else {
      const u = (1 - t) / (1 - peak);
      c.push([x1 + (xp - x1) * u, ay - H * G(u, mR)]);
    }
  }
  return brush(c, swell(w, 0, power));
}

export function build(o = {}) {
  const P = { ...BASE, ...o };
  const ay = CY + P.dy * P.polarity;
  // centre the whole wave: left tip c1 - a - 1.5gap, right tip c2 + b + 1.5gap
  const c1 = CX - P.b + P.x0;
  const c2 = c1 + P.a + P.b;
  const offs = [1.5, 0.5, -0.5, -1.5].map((k) => k * P.gap); // strand 0: outer crest / inner trough
  // vertical spacing: kH × gap, but the innermost strand keeps ≥ 30% of the lobe's height
  const vk = (H) => Math.min(P.kH, (0.7 * H) / (1.5 * P.gap));
  const peak = 0.5 + 0.16 * P.skew;
  const pieces = new Array(8);
  offs.forEach((off, i) => {
    // crest strand i  (logo L_i)
    const ai = P.a + off;
    const H1 = P.H1 + off * vk(P.H1);
    const mJc = (P.sigma * ai * 2 * (1 - peak)) / H1; // junction slope → Hermite slope (right half spans (1-peak)·2a)
    pieces[i * 2] = {
      outline: arch(c1 - ai, c1 + ai, H1 * P.polarity, P.W[i], ay, P.power, { mL: P.edge, mR: Math.min(2.9, mJc), peak }),
      origin: [c1, ay],
      meta: { lobe: "crest", strand: i },
    };
    // trough strand paired with crest strand 3 - i, so R0 is the outermost (lowest) trough strand
    const offT = offs[3 - i];
    const bi = P.b - offT;
    const H2 = P.H2 - offT * vk(P.H2);
    const mJt = (P.sigma * bi * 2 * peak) / H2;
    pieces[i * 2 + 1] = {
      outline: arch(c2 - bi, c2 + bi, -H2 * P.polarity, P.W[i] * P.fade, ay, P.power, { mL: Math.min(2.9, mJt), mR: P.edge, peak }),
      origin: [c2, ay],
      meta: { lobe: "trough", strand: i },
    };
  });
  return pieces;
}

export const POSES = {
  rest: {},
  // anticipation: the wave tenses — shorter, flatter, strands pulled tight into one cord
  coil: { a: 205, b: 235, H1: 96, H2: 82, gap: 32, kH: 1, W: [28, 25, 22, 19], fade: 1, skew: -0.3, dy: 14 },
  // the hit: max excursion, strands splay apart like struck bristles, peaks thrown forward
  kick: { a: 218, b: 258, H1: 176, H2: 160, gap: 68, kH: 0.8, W: [52, 46, 40, 33], fade: 1, skew: 0.06, sigma: 1.2, dy: 12 },
  // the cone pulls back: polarity flips, crest and trough trade places
  rebound: { a: 244, b: 294, H1: 146, H2: 112, gap: 68, fade: 0.9, polarity: -1, skew: -0.45, dy: 24 },
  // the 808 glide: wavelength stretches to the edges, level bleeds away, peaks lean forward
  glide: { a: 256, b: 310, H1: 122, H2: 92, gap: 58, kH: 0.85, skew: 0.75, W: [36, 32, 28, 24], fade: 0.8, dy: 30 },
};

// ---- transit: the logo turns a quarter --------------------------------------
// Each nest of the logo rotates a quarter-turn clockwise about its own centre
// — "((((" swings up into the crest, "))))" swings down into the trough — while
// the two nests slide apart and the strands bloom open mid-turn. At p = 0 it is
// exactly the logo; at p = 1 exactly the wave.
// Engine note: the straight-lerp alignment pairs points for zero rotation, so
// the transit re-indexes each target outline (same polygon, cyclic shift) to
// pair it with the quarter-turned logo crescent — tips stay on tips mid-turn.
const centroid = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
const LOGO = logoOutlines();
const NEST = [0, 1].map((side) => centroid(LOGO.filter((_, i) => i % 2 === side).flat()));
const TARGET = build();
const TNEST = [0, 1].map((side) => centroid(TARGET.filter((_, i) => i % 2 === side).flatMap((p) => p.outline)));

const shiftCache = new Map();
/** Cyclic shift of the target that best matches the quarter-turned logo piece (same polygon, re-indexed). */
function bestShift(i, logoPts, targetPts, P0, P1) {
  if (shiftCache.has(i)) return shiftCache.get(i);
  const n = logoPts.length;
  const lr = logoPts.map(([x, y]) => [-(y - P0[1]), x - P0[0]]); // logo local, rotated +90° (cw on screen)
  const tl = targetPts.map(([x, y]) => [x - P1[0], y - P1[1]]);
  let best = Infinity;
  let bs = 0;
  for (let sh = 0; sh < n; sh++) {
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const t = tl[(k + sh) % n];
      sum += (t[0] - lr[k][0]) ** 2 + (t[1] - lr[k][1]) ** 2;
    }
    if (sum < best) {
      best = sum;
      bs = sh;
    }
  }
  shiftCache.set(i, bs);
  return bs;
}

export function transit(p, logoPts, targetPts, i) {
  const side = i % 2;
  const sh = bestShift(i, logoPts, targetPts, NEST[side], TNEST[side]);
  targetPts = targetPts.map((_, k) => targetPts[(k + sh) % targetPts.length]);
  const e = smooth(p);
  const th = (Math.PI / 2) * e; // quarter-turn clockwise on screen
  const [c, s] = [Math.cos(th), Math.sin(th)];
  const P0 = NEST[side];
  const P1 = TNEST[side];
  const piv = [lerp(P0[0], P1[0], e), lerp(P0[1], P1[1], e)];
  const bloom = 1 + 0.18 * Math.sin(Math.PI * e); // strands open up mid-turn
  return logoPts.map(([x, y], k) => {
    const l = [x - P0[0], y - P0[1]];
    const t = [targetPts[k][0] - P1[0], targetPts[k][1] - P1[1]];
    const tu = [t[1], -t[0]]; // target un-rotated by -90°
    const m = [lerp(l[0], tu[0], e) * bloom, lerp(l[1], tu[1], e) * bloom];
    return [piv[0] + m[0] * c - m[1] * s, piv[1] + m[0] * s + m[1] * c];
  });
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build(POSES.rest) },
    { label: "coil", pieces: build(POSES.coil) },
    { label: "KICK", pieces: build(POSES.kick) },
    { label: "rebound (flip)", pieces: build(POSES.rebound) },
    { label: "glide", pieces: build(POSES.glide) },
  ],
  transit,
};
