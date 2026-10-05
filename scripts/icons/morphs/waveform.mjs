import { CX, CY, SPATIAL, brush, swell, line } from "../morph-kit.mjs";

/**
 * Waveform: eight upright brush bars (lens-tapered like the logo's crescents),
 * mirrored around the centre line like an oscilloscope trace. Each logo
 * crescent becomes the bar nearest it. They are drawn at full scale; the
 * runtime behaviour scales each bar like a level meter (down to a flat dash
 * in silence, up to a soft-capped 1.2× overshoot on hits).
 */
export default function waveform() {
  const H = 440; // at the meter's 1.2 overshoot cap this still fits the viewBox
  const GAP = 112; // bar spacing: a centred cluster, not a ruler across the whole logo
  const pieces = new Array(8);
  SPATIAL.forEach((logoIdx, i) => {
    const x = CX + (i - 3.5) * GAP;
    pieces[logoIdx] = {
      outline: brush(line([x, CY - H / 2], [x, CY + H / 2]), swell(44, 0, 0.4)),
      origin: [x, CY],
    };
  });
  return pieces;
}
