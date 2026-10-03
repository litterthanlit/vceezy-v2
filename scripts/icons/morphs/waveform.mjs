import { CY, SPATIAL, brush, swell, line } from "../morph-kit.mjs";

/** Waveform: eight swelled bars; they dance at runtime by scaling in y. */
export default function waveform() {
  const heights = [170, 290, 380, 250, 330, 380, 270, 160];
  const pieces = new Array(8);
  SPATIAL.forEach((logoIdx, i) => {
    const x = 148 + i * 149;
    const h = heights[i];
    pieces[logoIdx] = {
      outline: brush(line([x, CY - h / 2], [x, CY + h / 2]), swell(72, 0, 0.55)),
      origin: [x, CY],
    };
  });
  return pieces;
}
