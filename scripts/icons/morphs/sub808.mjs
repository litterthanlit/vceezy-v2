import { CX, CY, N, align, brush, flattenPath, logoPaths, resampleClosed, swell } from "../morph-kit.mjs";

/**
 * 808: one huge, slow cycle of a sine — the lowest note there is, filling the
 * whole width.
 *
 * The logo's two nests turn on their side. The left nest (L0..L3) becomes the
 * crest — four nested arches, outermost on top — and the right nest (R0..R3)
 * the trough. Each crest strand hands over to a trough strand at a pinch on
 * the axis (outer crest → inner trough, like one ribbon of four strands), so
 * the eight crescents draw one grooved sub wave whose tips fan out like brush
 * bristles at both ends.
 *
 * 808 decay: the trough is shallower and longer than the crest — the pitch
 * drops and the level falls as it rings out.
 *
 * Everything here is the REST pose. The runtime behaviour
 * (src/components/icons/morphs/sub808.ts) rebuilds the wave every frame from
 * these numbers (they ride along in each piece's `meta`) blended toward its
 * hold poses, and mirrors `arch` and `strands` below to do it. It checks in
 * development that its rebuild reproduces these outlines at rest.
 */
export const WAVE = {
  a: 236, // crest half-span (centre strand)
  b: 296, // trough half-span — longer: the pitch glides down
  H1: 166, // crest height (centre strand)
  H2: 110, // trough depth — shallower: the level decays
  gap: 70, // strand spacing on the axis
  kH: 0.95, // vertical spacing ÷ horizontal spacing
  W: [53, 46, 40, 33], // strand weight, outer → inner (logo-like: outer heaviest)
  power: 0.6, // swell profile
  fade: 0.84, // trough weight ÷ crest weight — the level bleeds away as it rings out
  sigma: 0.86, // slope every strand shares where crest hands over to trough (one ribbon)
  edge: Math.PI / 2, // end slope at the outer tips (π/2 = a pure sine)
  dy: 39, // drop the axis so the asymmetric wave sits optically centred
  skew: 0, // lean every peak toward +x
  polarity: 1, // −1 flips the wave (crest ↔ trough): the cone pulling back
};

/** Centre-line samples per arch (the runtime mirrors this). */
export const STEPS = 200;

/**
 * Arch from x0 to x1 on the axis ay, peak H (positive = up), built from two
 * Hermite halves so each end's slope is set on its own: mL / mR in "sine
 * units" (π/2 ≈ a pure half-sine). `peak` is where the crest sits as a
 * fraction of the span.
 */
export function arch(x0, x1, H, w, ay, power, mL, mR, peak) {
  const xp = x0 + (x1 - x0) * peak;
  const G = (u, m) => -2 * u ** 3 + 3 * u ** 2 + m * (u ** 3 - 2 * u ** 2 + u);
  const c = [];
  for (let j = 0; j <= STEPS; j++) {
    const t = j / STEPS;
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

/** The 8 strand outlines for wave parameters P, in logo piece order. */
export function strands(P) {
  const ay = CY + P.dy * P.polarity;
  const c1 = CX - P.b; // crest centre: the wave is centred tip to tip
  const c2 = c1 + P.a + P.b; // trough centre
  const offs = [1.5, 0.5, -0.5, -1.5].map((k) => k * P.gap);
  // vertical spacing is kH × gap, but the innermost strand keeps ≥ 30% of its lobe's height
  const vk = (H) => Math.min(P.kH, (0.7 * H) / (1.5 * P.gap));
  const peak = 0.5 + 0.16 * P.skew;
  const out = new Array(8);
  offs.forEach((off, i) => {
    // crest strand i (logo L_i)
    const ai = P.a + off;
    const H1 = P.H1 + off * vk(P.H1);
    const mJc = (P.sigma * ai * 2 * (1 - peak)) / H1;
    out[i * 2] = arch(c1 - ai, c1 + ai, H1 * P.polarity, P.W[i], ay, P.power, P.edge, Math.min(2.9, mJc), peak);
    // trough strand paired with crest strand 3 − i, so R0 is the outermost (lowest) trough strand
    const offT = offs[3 - i];
    const bi = P.b - offT;
    const H2 = P.H2 - offT * vk(P.H2);
    const mJt = (P.sigma * bi * 2 * peak) / H2;
    out[i * 2 + 1] = arch(c2 - bi, c2 + bi, -H2 * P.polarity, P.W[i] * P.fade, ay, P.power, Math.min(2.9, mJt), P.edge, peak);
  });
  return out;
}

const centroid = (list) => {
  let x = 0;
  let y = 0;
  for (const [px, py] of list) {
    x += px;
    y += py;
  }
  return [x / list.length, y / list.length];
};

/**
 * The transit turns each nest a quarter clockwise about its own centre, so
 * point k of a strand is paired with point k of its logo crescent turned a
 * quarter — tips stay on tips mid-turn. The builder's default alignment pairs
 * for zero rotation, so the outlines are aligned here instead.
 */
function alignTurned(logo, target, from, to) {
  const turned = logo.map(([x, y]) => [-(y - from[1]) + to[0], x - from[0] + to[1]]);
  return align(turned, target);
}

export default function sub808() {
  const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
  const target = strands(WAVE).map((o) => resampleClosed(o));
  // Pivots: each nest's centroid in the logo and in the wave (left = crest, right = trough).
  const nests = [0, 1].map((side) => ({
    from: centroid(logo.filter((_, i) => i % 2 === side).flat()),
    to: centroid(target.filter((_, i) => i % 2 === side).flat()),
  }));
  const { W, ...rest } = WAVE;
  return target.map((pts, i) => {
    const { from, to } = nests[i % 2];
    const outline = alignTurned(logo[i], pts, from, to);
    if (outline.length !== N) throw new Error("808: strands must be resampled to N points");
    return {
      outline,
      aligned: true,
      origin: to,
      meta: { strand: i >> 1, from, ...rest, W },
    };
  });
}
