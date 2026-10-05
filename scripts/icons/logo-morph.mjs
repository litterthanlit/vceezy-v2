/**
 * Builds logo morph data from the morph modules in ./morphs.
 *
 * Each module returns 8 pieces ({ outline, origin, meta? }) in logo piece
 * order. Here every outline is resampled to N points spaced evenly along it
 * and rotated/reversed to line up with its logo crescent, so interpolation
 * never twists. A piece whose transit doesn't start by lerping straight from
 * the logo can line its points up by where they do start instead: its
 * optional `alignBy(pts)` maps the resampled outline to those stand-in
 * positions, used for the alignment only. A piece flagged `sampled` already
 * has exactly N points, placed where its runtime wants them (say, extra
 * points round a small cap), and skips the resampling — it is only aligned.
 * `meta` is passed through untouched to the runtime behaviour.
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
    targets[name] = pieces.map((piece, i) => {
      if (piece.sampled && piece.outline.length !== N) throw new Error(`morph "${name}" piece ${i} is sampled but has ${piece.outline.length} points, not ${N}`);
      const pts = piece.sampled ? piece.outline : resampleClosed(piece.outline);
      const ref = piece.alignBy ? piece.alignBy(pts) : pts;
      // Each point carries its index through the alignment, so the stand-ins' order applies to the real points.
      const order = align(logo[i], ref.map(([x, y], k) => [x, y, k]));
      return {
        pts: flat(order.map((p) => pts[p[2]])),
        origin: piece.origin.map(round1),
        ...(piece.meta ? { meta: piece.meta } : {}),
      };
    });
  }
  return { exact, logo: logo.map(flat), targets };
}
