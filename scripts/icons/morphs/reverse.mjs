import { CX, CY, curve, line, sampleEdges } from "../morph-kit.mjs";

/**
 * Reverse: a sound played backwards. It comes out of nothing, opens
 * exponentially, and at its loudest is cut dead. Eight strands share one
 * envelope and one straight edge; the empty third after it is the point.
 */
const X0 = 47;
const CUT = 1010;
/** Steepness of the swell. */
const RISE = 3.4;
const PITCH = 68;
const INK = 0.62;
/** Half thickness of the line the strands lie in before they open. */
const SPINE = 2.5;

export default function reverse() {
  const env = (x) => (Math.exp((RISE * (x - X0)) / (CUT - X0)) - 1) / (Math.exp(RISE) - 1);
  // Strands top to bottom; outer crescents take the outer strands.
  const strand = [0, 7, 1, 6, 2, 5, 3, 4];
  return strand.map((n) => {
    const off = (n - 3.5) * PITCH;
    const half = (PITCH * INK) / 2;
    const upper = curve((x) => [x, CY + (off - half) * env(x) - SPINE], X0, CUT);
    const lower = curve((x) => [x, CY + (off + half) * env(x) + SPINE], CUT, X0);
    return {
      outline: sampleEdges([upper, line(upper.at(-1), lower[0]), lower, line(lower.at(-1), upper[0])]),
      origin: [CX, CY],
      sampled: true,
      meta: { off, half, x0: X0, x1: CUT, rise: RISE, spine: SPINE },
    };
  });
}
