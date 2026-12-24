import { CX, CY, arc, curve, line, sampleEdges } from "../morph-kit.mjs";

/**
 * Sidechain: a held chord with a kick pressing into it. Seven strata of
 * sustained sound bow under one heavy round hit; the pressure is spent on the
 * way down, so the layers crowd together beneath it and lie flat at the floor.
 *
 * Every stratum j (0 = top) follows the same field, which the runtime
 * re-evaluates as the press changes: see `strata` in sidechain.ts.
 */
const X0 = 47;
const X1 = 1287;
/** Where the hit lands: off centre, so the layers run on past it. */
const BX = 470;
const R = 108;
/** Top stratum when nothing presses, and the free distance between strata. */
const TOP = 252;
const GAP = 46;
/** How far the top stratum gives, and how wide the dent is. */
const PRESS = 172;
const WIDE = 215;
/** Ink as a share of the local gap: squeezed layers thin out. */
const INK = 0.54;

export default function sidechain() {
  const field = { bx: BX, top: TOP, gap: GAP, press: PRESS, wide: WIDE, ink: INK, r: R };
  const dent = (x) => Math.exp(-(((x - BX) / WIDE) ** 2));
  const give = (j) => PRESS * (1 - j / 7);
  const mid = (j, x) => TOP + j * GAP + give(j) * dent(x);
  const half = (x) => ((GAP - (PRESS / 7) * dent(x)) * INK) / 2;
  const edge = (j, side) => (x) => [x, mid(j, x) + side * half(x)];
  const strata = Array.from({ length: 7 }, (_, j) => {
    const upper = curve(edge(j, -1), X0, X1);
    const lower = curve(edge(j, 1), X1, X0);
    return {
      outline: sampleEdges([upper, line(upper.at(-1), lower[0]), lower, line(lower.at(-1), upper[0])]),
      origin: [CX, CY],
      sampled: true,
      meta: { ...field, j },
    };
  });
  const by = mid(0, BX) - half(BX) - R - 5;
  const hit = { outline: sampleEdges([arc([BX, by], R, 0, 360)]), origin: [BX, by], sampled: true, meta: { ...field, j: -1 } };
  // The hit comes from the innermost crescent, so it lands first; the strata fill in from the outer rings.
  return [strata[0], strata[1], strata[2], strata[3], strata[4], strata[5], hit, strata[6]];
}
