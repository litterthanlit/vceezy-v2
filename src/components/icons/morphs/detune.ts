import { need } from "./dots";
import { CENTER, clamp01 } from "./fx";
import { defineSound } from "./sound";

/**
 * Detune: two tones being tuned by ear. While they agree the field stands
 * still. As one is bent away, the bands sweep across from source to source,
 * faster the further out it is, and thin each time the two cancel. Then it is
 * bent back into tune, and past it.
 *
 * A band that reaches a source folds to nothing there and opens again at the
 * other one, so eight pieces make an endless field.
 */
const [CX, CY] = CENTER;
const PHRASE = 7;
/** Furthest the field is bent, in c: two bands either way. */
const BEND = 0.5;
/** Distance between bands in c. */
const PITCH = 0.25;
/** How much the bands thin where the tones cancel. */
const CANCEL = 0.45;
/** Bands fold away over this much of c next to a source. */
const FOLD = 0.1;

export const detune = defineSound({
  phrase: PHRASE,
  start: 0,
  // In tune, half way through the phrase.
  quiet: [3.2, 3.8],
  read({ meta, pts }) {
    const n = (key: string) => need(meta, key, "detune");
    const d = { c: n("c"), half: n("half"), a: n("a"), rx: n("rx"), ry: n("ry"), e: new Float64Array(pts.length / 2), q: new Float64Array(pts.length / 2) };
    // Each point's place in the band: across it (−1…1) and along it (−1…1 of its reach).
    for (let k = 0; k < d.e.length; k++) {
      const x = pts[2 * k] - CX;
      const y = pts[2 * k + 1] - CY;
      const c = (Math.hypot(x + d.a, y) - Math.hypot(x - d.a, y)) / (2 * d.a);
      d.e[k] = Math.max(-1, Math.min(1, (c - d.c) / d.half));
      d.q[k] = Math.max(-1, Math.min(1, y / Math.sqrt(1 - c * c) / reach(d, c)));
    }
    return d;
  },
  init: () => ({ c: 0, half: 0 }),
  piece(v, d, c) {
    // Starts in tune, so it needs no fade from rest. Going home the field stays bent where it was:
    // unbending it would drag folded bands back across the page.
    const bend = BEND * Math.sin((2 * Math.PI * c) / PHRASE) ** 3;
    v.c = ((d.c + bend + 3) % 2) - 1;
    const cancel = 1 - CANCEL * Math.sin((Math.PI * bend) / PITCH) ** 2;
    v.half = d.half * cancel * clamp01((1 - Math.abs(v.c)) / FOLD);
  },
  point(v, d, _x, _y, k, out) {
    const c = v.c + d.e[k] * v.half;
    const q = d.q[k] * reach(d, c);
    out[0] = CX + c * Math.hypot(d.a, q);
    out[1] = CY + Math.sqrt(Math.max(0, 1 - c * c)) * q;
  },
});

/** How far along the band at c the field reaches (as in scripts/icons/morphs/detune.mjs). */
function reach(d: { a: number; rx: number; ry: number }, c: number) {
  return Math.sqrt((1 - (c * d.a) ** 2 / d.rx ** 2) / (c ** 2 / d.rx ** 2 + (1 - c * c) / d.ry ** 2));
}
