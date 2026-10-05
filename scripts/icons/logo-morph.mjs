/**
 * Builds logo morph data from the morph modules in ./morphs.
 *
 * Each module returns 8 pieces ({ outline, origin, meta? }) in logo piece
 * order. Here every outline is resampled to N points spaced evenly along it
 * and rotated/reversed to line up with its logo crescent, so interpolation
 * never twists — unless the piece says `aligned: true`: then its outline is
 * already N points paired with the logo its own way (e.g. for a transit that
 * turns pieces), and is kept as is. `meta` is passed through untouched to the
 * runtime behaviour.
 */
import { N, flattenPath, resampleClosed, align, logoPaths } from "./morph-kit.mjs";
import { morphs } from "./morphs/index.mjs";

export { N };

const round1 = (n) => Math.round(n * 10) / 10;
const flat = (pts) => pts.flatMap(([x, y]) => [round1(x), round1(y)]);

export function buildLogoMorph() {
  const exact = logoPaths();
  const logo = exact.map((d) => resampleClosed(flattenPath(d)));

  const targets = {};
  for (const [name, build] of Object.entries(morphs)) {
    const pieces = build();
    if (pieces.length !== 8 || pieces.some((p) => !p?.outline || !p?.origin)) {
      throw new Error(`morph "${name}" must return 8 pieces with outline and origin`);
    }
    targets[name] = pieces.map((piece, i) => ({
      pts: flat(piece.aligned ? piece.outline : align(logo[i], resampleClosed(piece.outline))),
      origin: piece.origin.map(round1),
      ...(piece.meta ? { meta: piece.meta } : {}),
    }));
  }
  return { exact, logo: logo.map(flat), targets };
}
