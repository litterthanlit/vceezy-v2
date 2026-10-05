import { CY, line, arc } from "../morph-kit.mjs";

/**
 * A row of round dots on the centre line, as ONE closed outline (shared by
 * the waveform and the bass; their runtime counterpart is
 * src/components/icons/morphs/dots.ts).
 *
 * The outline runs left → right over the tops of the dots, round the last
 * one, and back right → left under them, joined by zero-width seams on CY
 * that the way out and the way back share. The runtime moves, swells and
 * stretches each dot about its own centre and keeps every seam on CY, so the
 * seams never enclose any area. A single dot is just its circle.
 *
 * The builder resamples each outline evenly by arc length, so drawing the
 * dots at rest (rather than as the shapes the runtime stretches them into)
 * gives every dot ~20 points all round, and its caps stay round at any size.
 */
export function dotRow(xs, r) {
  const n = xs.length;
  // Angles are degrees clockwise on screen: 180 → 360 runs over the top of a dot, 0 → 180 under it.
  if (n === 1) return arc([xs[0], CY], r, 0, 360, 64).slice(0, -1);
  const seam = (a, b) => line([a, CY], [b, CY], 8);
  const outline = [...arc([xs[0], CY], r, 0, 360, 64)]; // the first dot, all the way round
  for (let j = 1; j < n - 1; j++) outline.push(...seam(xs[j - 1] + r, xs[j] - r), ...arc([xs[j], CY], r, 180, 360, 32));
  outline.push(...seam(xs[n - 2] + r, xs[n - 1] - r), ...arc([xs[n - 1], CY], r, 180, 540, 64)); // the last dot, all the way round
  for (let j = n - 2; j > 0; j--) outline.push(...seam(xs[j + 1] - r, xs[j] + r), ...arc([xs[j], CY], r, 0, 180, 32));
  outline.push(...seam(xs[1] - r, xs[0] + r).slice(0, -1)); // home to the start, without repeating it
  return outline;
}
