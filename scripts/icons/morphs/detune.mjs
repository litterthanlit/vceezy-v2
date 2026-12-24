import { CX, CY, SPATIAL, curve, sampleEdges } from "../morph-kit.mjs";

/**
 * Detune: two tones nearly in tune, heard from two points. Where their waves
 * arrive together there is ink; where they cancel there is paper. Bands of
 * equal path difference are hyperbolas round the two sources, so the field
 * pinches at the waist and flares away from it. The sources are never drawn.
 *
 * Coordinates are elliptic about the sources: c = path difference / their
 * distance apart (−1…1, evenly spaced on the axis), q = distance along a band.
 */
/** Half the distance between the sources. */
const A = 330;
/** Reach of the field. */
const RX = 622;
const RY = 262;
/** Half width of a band in c: under half of its share, so silence outweighs sound a little. */
const HALF = 0.06;

/** How far along the band at c the field reaches. */
const reach = (c) => Math.sqrt((1 - (c * A) ** 2 / RX ** 2) / (c ** 2 / RX ** 2 + (1 - c * c) / RY ** 2));
const at = (c, e) => {
  const q = e * reach(c);
  return [CX + c * Math.hypot(A, q), CY + Math.sqrt(1 - c * c) * q];
};

export default function detune() {
  const pieces = [];
  for (let n = 0; n < 8; n++) {
    const c = -0.875 + n * 0.25;
    pieces[SPATIAL[n]] = {
      outline: sampleEdges([
        curve((e) => at(c - HALF, e), 1, -1),
        curve((u) => at(u, -1), c - HALF, c + HALF),
        curve((e) => at(c + HALF, e), -1, 1),
        curve((u) => at(u, 1), c + HALF, c - HALF),
      ]),
      origin: [CX, CY],
      sampled: true,
      meta: { c, half: HALF, a: A, rx: RX, ry: RY },
    };
  }
  return pieces;
}
