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
  a: 282, // crest half-span (centre strand)
  b: 335, // trough half-span — longer: the pitch glides down
  H1: 186, // crest height (centre strand)
  H2: 140, // trough depth — shallower: the level decays
  gap: 62, // strand spacing, horizontal (on the axis) and vertical
  kH: 0.95, // vertical spacing / horizontal spacing
  W: [44, 38, 33, 28], // strand weight, outer → inner (logo-like: outer heaviest)
  power: 0.6, // swell profile
  dy: 22, // drop the axis so the asymmetric wave sits optically centred
  skew: 0, // lean every peak toward +x (motion)
  polarity: 1, // -1 flips the wave (crest ↔ trough): the cone pulling back
  x0: 0,
};

/** Half-sine arch from x0 to x1 on the axis, peak H (up), peak leaned by `skew`. */
export function arch(x0, x1, H, w, ay, power, skew = 0, steps = 180) {
  const c = Array.from({ length: steps + 1 }, (_, j) => {
    const t = j / steps;
    const tw = t + (skew * 0.3 * Math.sin(Math.PI * t)) / Math.PI;
    return [x0 + (x1 - x0) * t, ay - H * Math.sin(Math.PI * tw)];
  });
  return brush(c, swell(w, 0, power));
}

export function build(o = {}) {
  const P = { ...BASE, ...o };
  const ay = CY + P.dy * P.polarity;
  const c1 = CX - (P.a + P.b) / 2 + P.x0;
  const c2 = c1 + P.a + P.b;
  const offs = [1.5, 0.5, -0.5, -1.5].map((k) => k * P.gap); // strand 0: outer crest / inner trough
  // vertical spacing: kH × gap, but the innermost strand keeps ≥ 40% of the lobe's height
  const vk = (H) => Math.min(P.kH, (0.6 * H) / (1.5 * P.gap));
  const pieces = new Array(8);
  offs.forEach((off, i) => {
    const ai = P.a + off;
    const H1 = (P.H1 + off * vk(P.H1)) * P.polarity;
    pieces[i * 2] = { outline: arch(c1 - ai, c1 + ai, H1, P.W[i], ay, P.power, P.skew), origin: [c1, ay], meta: { lobe: "crest", strand: i } };
    const offT = offs[3 - i]; // R0 = outermost (lowest) trough strand
    const bi = P.b - offT;
    const H2 = -(P.H2 - offT * vk(P.H2)) * P.polarity;
    pieces[i * 2 + 1] = { outline: arch(c2 - bi, c2 + bi, H2, P.W[i], ay, P.power, P.skew), origin: [c2, ay], meta: { lobe: "trough", strand: i } };
  });
  return pieces;
}

export const POSES = {
  rest: {},
  // the wave tenses: shorter, flatter, strands pulled tight
  coil: { a: 215, b: 245, H1: 104, H2: 86, gap: 38, kH: 0.85, W: [34, 30, 26, 22] },
  // the hit: max excursion, strands splay apart like struck bristles
  kick: { a: 250, b: 290, H1: 198, H2: 178, gap: 74, kH: 0.75, W: [52, 46, 40, 34] },
  // the cone pulls back: polarity flips, crest and trough trade places
  rebound: { a: 270, b: 320, H1: 150, H2: 120, gap: 58, polarity: -1, skew: -0.5 },
  // the 808 glide: wavelength stretches to the edges, level bleeds away, peaks lean forward
  glide: { a: 300, b: 352, H1: 120, H2: 70, gap: 48, skew: 0.8, W: [38, 33, 29, 25], dy: 30 },
};

// ---- transit: the logo turns a quarter --------------------------------------
// Each nest of the logo rotates a quarter-turn clockwise about its own centre
// — "((((" swings up into the crest, "))))" swings down into the trough — while
// the two nests slide apart and the strands bloom open mid-turn. At p = 0 it is
// exactly the logo; at p = 1 exactly the wave.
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
