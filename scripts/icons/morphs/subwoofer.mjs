import { CX, CY } from "../morph-kit.mjs";
import { logoOrder, pairWith, stroke } from "./strokes.mjs";

/**
 * Subwoofer, as a system icon: a cabinet seen square on, its one big driver
 * (surround ring and dust cap) in the middle, and sound going out both ways
 * as clean arcs. One stroke weight, round ends, everything concentric about
 * the logo's centre.
 *
 *   L0 R0  the outer arcs
 *   L1 R1  the inner arcs
 *   L2 R2  the cabinet: each half a "[" or "]" from the top's middle to the
 *          bottom's, lapped where they meet (see ./strokes.mjs)
 *   L3     the surround: a ring, one stroke lapped onto itself at its right
 *   R3     the dust cap: a disc, drawn as a stroke as wide as its radius
 *
 * Every piece is a stroke along an arc of a circle about the centre (the
 * cabinet's halves aside), so the runtime
 * (src/components/icons/morphs/subwoofer.ts) can redraw it at another radius
 * or span from each point's centreline angle `phi` alone, keeping its weight.
 * Each stroke is paired point for point with the logo crescent it grows from
 * (`from`, see pairWith), and put in the order the builder keeps (logoOrder),
 * so the per-point lists in `meta` match `pts` by index.
 */

/** Stroke weight (logo units): ~1.5px in the 90px navbar, as the cassette's. */
const W = 22;
/** The cabinet's centreline: width, height, corner radius. */
const CAB = { w: 360, h: 360, r: 56 };
/** The surround's centreline radius, and the dust cap's radius. */
const DRIVER = { ring: 118, cap: 36 };
/**
 * The air. An arc lives through four stages, a beat apart: born at radius
 * stage[0], short enough to clear the cabinet's corners, then stage[1] and
 * stage[2] (where the inner and outer arcs rest), gone by stage[3]. Its
 * half-height is half[g] at stage g, and linear in its radius between.
 */
const AIR = { stage: [236, 262, 342, 430], half: [96, 146.5, 201, 250] };

const RAD = Math.PI / 180;
const round2 = (v) => Math.round(v * 100) / 100;

/** A circle's centreline about the centre, radius r, from angle a0 to a1 (deg, clockwise on screen from east). */
const circle = (r, a0, a1, n = 720) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [CX + r * Math.cos(a * RAD), CY + r * Math.sin(a * RAD), a];
  });

/** An arc's half-span (deg) at radius r (see AIR). */
export function span(r) {
  const { stage, half } = AIR;
  const g = r < stage[1] ? 0 : r < stage[2] ? 1 : 2;
  return Math.asin((half[g] + ((half[g + 1] - half[g]) * (r - stage[g])) / (stage[g + 1] - stage[g])) / r) / RAD;
}

/** Half the cabinet (side −1 left, +1 right), top middle round its side to bottom middle. */
function cabinet(side) {
  const { w, h, r } = CAB;
  const x = CX + (side * w) / 2 - side * r;
  const corner = (cy, a0, a1) => circle(r, a0, a1, 90).map(([px, py]) => [px + x - CX, py + cy - CY]);
  const [top, bottom] = [CY - h / 2 + r, CY + h / 2 - r];
  const path = side < 0 ? [...corner(top, 270, 180), ...corner(bottom, 180, 90)] : [...corner(top, 270, 360), ...corner(bottom, 0, 90)];
  return [[CX, CY - h / 2], ...path, [CX, CY + h / 2]];
}

/**
 * Pair a stroke with logo crescent i and emit it in the builder's order.
 * `outer` is which edge of the stroke (+1 the one left of its travel) lands
 * on the crescent's outer edge; every centreline here runs top to bottom of
 * its crescent, so it is +1 on the left and −1 on the right.
 */
function emit(i, centre, opts, meta, w = W) {
  const st = stroke(centre, w, opts);
  const { from } = pairWith(i, st, { outer: i % 2 ? -1 : 1 });
  const order = logoOrder(i, from);
  const pick = (list) => order.map((k) => list[k]);
  const at = pick(from);
  const round = st.more[0].length > 0;
  return {
    outline: pick(st.outline),
    sampled: true,
    alignBy: () => at,
    origin: [CX, CY],
    meta: {
      ...meta,
      w,
      from: at.flatMap(([x, y]) => [Math.round(x), Math.round(y)]),
      ...(round && { phi: pick(st.more).map(([a]) => round2(a)) }),
    },
  };
}

/** An arc of the air on side −1 (left) or +1, at resting stage g. */
function arc(i, g) {
  const r = AIR.stage[g];
  const side = i % 2 ? 1 : -1;
  const a = span(r);
  const mid = side < 0 ? 180 : 0;
  // top to bottom: anticlockwise on the left, clockwise on the right
  return emit(i, circle(r, mid - side * a, mid + side * a), {}, { role: "air", r, mid, ...AIR, rest: g });
}

export default function subwoofer() {
  const { ring, cap } = DRIVER;
  const lap = { caps: ["lap", "lap"] };
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]
  return [
    arc(0, 2),
    arc(1, 2),
    arc(2, 1),
    arc(3, 1),
    emit(4, cabinet(-1), lap, { role: "cabinet" }),
    emit(5, cabinet(1), lap, { role: "cabinet" }),
    // the "(" closes round to the right into the ring: its middle stays left, its tips sweep round to meet
    emit(6, circle(ring, 0, -360), lap, { role: "ring", r: ring }),
    // the ")" closes round to the left into the disc, and shrinks into it: a stroke round its middle as wide as its radius
    emit(7, circle(cap / 2, 180, 540), lap, { role: "cap", r: cap / 2 }, cap),
  ];
}
