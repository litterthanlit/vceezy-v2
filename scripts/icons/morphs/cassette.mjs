import { CX, CY, arc } from "../morph-kit.mjs";
import { filleted, fromLogo, stroke } from "./strokes.mjs";

/**
 * Cassette, drawn like a professional line icon: one stroke weight
 * throughout, true round corners, round caps.
 *
 *   L0 R0  the shell: a rounded rectangle, each half from the top centre
 *          round to the bottom centre, lapped where the halves meet so it
 *          reads as one unbroken outline.
 *   L1 R1  the head bridge: the trapezoid where the tape runs past the heads,
 *          standing on the shell's bottom edge, its legs running into it.
 *   L2 R2  the tape wound on each reel: a ring round the hub.
 *   L3 R3  the hub: a smaller ring with teeth round its inside, like a real
 *          cassette's. Both reels are the same shape and six-fold symmetric,
 *          so turning both the same way (as a real tape does) they always
 *          look alike, and the teeth show the roll.
 *
 * The rings are strokes that run a little past a full turn, so their square
 * ends overlap inside the band, on the side facing the middle: growing from
 * the logo's "(" and ")", each crescent closes round into its ring, and its
 * ends meet a moment before it lands. Every reel is centred on its hub (the
 * piece's origin), so the runtime spins it by turning it about its origin.
 *
 * Each stroke is paired with the logo crescent it grows from (`fromLogo`),
 * point for point: `meta.from` is the crescent's own outline and
 * `meta.proto` the stroke laid along the crescent's midline, the crescent's
 * tips at the stroke's ends, so the runtime can thin each crescent into a
 * stroke where it stands and bend that into place.
 */

/** Stroke weight of every part (logo units): ~2px in the 90px navbar. */
const W = 28;
/** Shell centreline: half width, top, bottom, corner radius. */
const SHELL = { halfW: 300, top: 90, bottom: 474, r: 62 };
/** Head bridge centreline: top edge y, its corners' x from the centre, where its legs meet the shell, corner radius. */
const BRIDGE = { top: 392, x: 176, foot: 212, r: 20 };
/** Reel hubs: x from the centre (the spacing the user picked), y. */
const HUB = { x: 136, y: 248 };
/** Centreline radius of each reel's rings: the tape, the hub. */
const REEL = { tape: 80, hub: 34 };
/** The hub's teeth: how many, how far they reach in (× half the stroke), their flat top and soft shoulder (shares of the spacing). */
const TEETH = { n: 6, depth: 0.4, top: 0.08, shoulder: 0.08 };
/** How far a ring's ends overlap (logo units, along the ring). */
const RING_LAP = 16;

/** Height of the hub's teeth `turns` round the ring from its start, which falls midway between two teeth. */
function teeth(turns) {
  const d = Math.abs(((turns * TEETH.n) % 1) - 0.5);
  const x = Math.min(1, Math.max(0, (TEETH.top + TEETH.shoulder - d) / TEETH.shoulder));
  return TEETH.depth * x * x * (3 - 2 * x);
}

export default function cassette() {
  const { halfW, top, bottom } = SHELL;
  // whole units: these only steer the travel, where half a unit never shows
  const flat = (pts) => pts.flatMap(([x, y]) => [Math.round(x), Math.round(y)]);
  /**
   * Logo pieces i (left) and i + 1 (right) from the left half of a stroke and
   * its mirror image (`orient`: see fromLogo), turning about `origin`
   * (mirrored for the right). Each carries its `from` and `proto` for the runtime.
   */
  const pair = (i, st, orient, origin = [CX, CY]) =>
    [i, i + 1].map((j) => {
      const { outline, from, proto } = fromLogo(j, st, orient);
      return {
        outline,
        sampled: true,
        alignBy: () => from,
        origin: j === i ? origin : [2 * CX - origin[0], origin[1]],
        meta: { from: flat(from), proto: flat(proto) },
      };
    });

  const shell = pair(
    0,
    stroke(
      filleted(
        [
          [CX, top],
          [CX - halfW, top],
          [CX - halfW, bottom],
          [CX, bottom],
        ],
        SHELL.r
      ),
      W,
      { caps: ["lap", "lap"] }
    ),
    { outer: 1 } // top centre ← the crescent's top tip; the outside ← its outer edge
  );
  // The leg runs on to the shell's centreline, so its square foot is buried in the shell's stroke.
  const bridge = pair(
    2,
    stroke(
      filleted(
        [
          [CX, BRIDGE.top],
          [CX - BRIDGE.x, BRIDGE.top],
          [CX - BRIDGE.foot, bottom],
        ],
        BRIDGE.r
      ),
      W,
      { caps: ["lap", "butt"] }
    ),
    { outer: 1 } // centre ← the top tip, foot ← the bottom tip; the top edge's outside ← the outer edge
  );

  const centre = [CX - HUB.x, HUB.y];
  /**
   * A reel ring: on the left it runs clockwise from the side facing the
   * middle, so its start takes the crescent's bottom tip and its inside
   * (+ edge, where the hub's teeth are) the crescent's inner edge.
   */
  const reel = (i, r, toothed = false) => {
    const span = 360 + (RING_LAP / r) * (180 / Math.PI);
    const bulge = toothed ? (s) => teeth((s * span) / 360) : undefined;
    return pair(i, stroke(arc(centre, r, 0, span, Math.ceil(span)), W, { caps: ["butt", "butt"], bulge }), { flip: true, outer: -1 }, centre);
  };

  return [...shell, ...bridge, ...reel(4, REEL.tape), ...reel(6, REEL.hub, true)];
}
