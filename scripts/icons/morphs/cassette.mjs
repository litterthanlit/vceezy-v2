import { CX, CY, arc } from "../morph-kit.mjs";
import { crescent, logoOrder, pairWith, stroke } from "./strokes.mjs";

/**
 * Cassette, as the user sketched it: a box seen from up and to the left, so
 * its top and left sides show, with two small reels and the head bridge
 * standing on its bottom edge. Line-icon strokes of one weight, true round
 * corners.
 *
 *   L0 R0  the box's outline: the back face's top and left edges, the front
 *          face's right and bottom edges, and the two edges between them.
 *   L1 R1  the front face's top edge and (L1) its left edge, with the edge
 *          from its top-left corner back to the back face's.
 *   L2 R2  the reels: a pair of crescents, "( )", round a toothed hub. The
 *          crescents are the tape wound on the reel, drawn like the logo's
 *          own innermost pair. L2 grows from "(", R2 from ")".
 *   L3 R3  the head bridge, each half with its screw hole and slit, and the
 *          slab's top face behind its top edge.
 *
 * A piece holds several separate parts in one outline (see ./dots.mjs for
 * the trick): each extra part's loop is spliced into the outline where the
 * two come closest, joined by a seam the outline runs out and back along,
 * so it never encloses any area. Kept short and clear of every other part,
 * a seam never shows: one crossing another part can leave a hairline where
 * the browser rasterises it.
 *
 * Box and bridge pieces have a second, flat pose, `base`, which the morph
 * travels to and from: the case a plain front face, each half of it a "[" or
 * "]" from the top's middle to the bottom's, so the four outer crescents
 * close onto it nested as they are in the logo and never cross; the bridge a
 * narrow block in the middle with no top face, holes or slits (so it drops
 * between the reels' crescents rather than through them). The runtime draws
 * base + (pts − base) × λ, popping the case and the bridge into 3D: the back
 * face slides out. The front face's half-outlines keep their place, and
 * where they run along the outline they narrow into its ink (`under`), so no
 * edge is drawn twice. It pumps the depth on the
 * beat by moving each point k × `depth` further, k being the share of the
 * depth it moves with (1 on a back face, 0 on the front).
 *
 * Each main stroke is paired with the logo crescent it grows from: `from` is
 * where each point starts (on the crescent) and `proto` the stroke laid
 * along the crescent's midline (see ./strokes.mjs), so the runtime can thin
 * each crescent into a stroke where it stands and bend that into place.
 * Extra parts start on the point of their main stroke they are seamed to
 * and ride it there, so they enclose no area until λ grows them.
 *
 * The reels' runtime rebuilds them every frame: `part` says which part a
 * point belongs to (0 crescent A, 1 crescent B, 2 the hub's ring, 3 its
 * teeth) and `loc` where it sits about the hub at rest, B's points given as
 * their twins on A, so B can flip across from A to the far side. Only the
 * teeth turn: a turning ring looks the same, and holding it still keeps the
 * seam to it from ever swinging round across it. A reel's `from` is its crescent: a
 * crescent closes into a crescent with no stroke in between, B starting on
 * A and the hub on a point of it.
 */

/** Stroke weight (logo units): ~1.5px in the 90px navbar. */
const W = 22;
/** Width (× W) at rest of a stroke running inside another's: its edges stay clear of the other's, so they never double up. */
const UNDER = 0.8;
/** The front face: width, height, corner radius; and how far the back face sits up and to the left (both ways). */
const BOX = { w: 620, h: 392, r: 42, d: 48 };
/** Reels: hubs' spacing either side of the face's centre (the user's pick), and their height above it. */
const REEL = { x: 136, y: 50 };
/** Tape crescents: outer radius at rest, thickness at the middle (× radius), the angle each spans (degrees), points on the outer arc (tips included) and inner arc. */
const PACK = { R: 70, thick: 0.3, span: 128, outer: 23, inner: 20 };
/** The hub: centreline radius, ring width, points round its outside; its teeth: how many, how deep, half-angles at base and tip (degrees). */
const HUB = { r: 24, w: 10, outer: 12, teeth: 6, depth: 7, base: 10, tip: 7 };
/** The head bridge: its top's height above the bottom edge, its sides' x from the centre, corner radius, depth of its top face, and its width when flat (share). */
const BRIDGE = { top: 90, x: 168, r: 16, d: 30, narrow: 0.3 };
/** Screw holes and slits on the bridge's face: x from the centre, size, width; points round a hole, on each end of a slit. */
const SCREW = { x: 118, r: 12, w: 9, pts: 12 };
const SLIT = { x: 38, h: 13, w: 10, pts: 6 };

const D2R = Math.PI / 180;
const round1 = (v) => Math.round(v * 10) / 10;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const polar = (c, r, deg) => [c[0] + r * Math.cos(deg * D2R), c[1] + r * Math.sin(deg * D2R)];
const plus = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1]];

/** The front face. */
const F = (() => {
  const x0 = CX - BOX.w / 2 + BOX.d / 2;
  const y0 = CY - BOX.h / 2 + BOX.d / 2;
  return { x0, y0, x1: x0 + BOX.w, y1: y0 + BOX.h, mx: x0 + BOX.w / 2, my: y0 + BOX.h / 2 };
})();
/** The front face's corner centres. */
const C = {
  tl: [F.x0 + BOX.r, F.y0 + BOX.r],
  tr: [F.x1 - BOX.r, F.y0 + BOX.r],
  bl: [F.x0 + BOX.r, F.y1 - BOX.r],
  br: [F.x1 - BOX.r, F.y1 - BOX.r],
};
/** The box's depth: how far the back face sits from the front. */
const DEPTH = [-BOX.d, -BOX.d];

/**
 * A centreline point: where it is at rest, where it lies in the flat pose,
 * the share of the depth it moves with, and its stroke's width at rest (× W).
 */
const at = (rest, base = rest, k = 0, w = 1) => [rest[0], rest[1], base[0], base[1], k, w];
/** Points round a rounded corner (centre c, radius r) from a0 to a1 degrees, one per degree. */
const turn = (c, r, a0, a1) => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0)));
  return Array.from({ length: n + 1 }, (_, j) => polar(c, r, a0 + ((a1 - a0) * j) / n));
};
/** The box's corner c from a0 to a1 degrees, on the front face (k 0) or the back face (k 1), which lies on the front when flat. */
const corner = (c, a0, a1, k = 0) => turn(c, BOX.r, a0, a1).map((p) => at(plus(p, DEPTH, k), p, k));

/**
 * A stroke's points: rest position, flat position (`base`) and depth share
 * `k`. It is laid out along its rest centreline, or along its flat one
 * (`flat`) where that is the longer, so neither pose runs short of points;
 * only a stroke laid out flat can narrow at rest.
 */
function strokePoints(centre, opts, { flat = false } = {}) {
  const path = centre.map(([x, y, bx, by, k, w]) => (flat ? [bx, by, x, y, k, w] : [x, y, bx, by, k, w]));
  const st = stroke(path, W, opts);
  const pts = st.outline.map((pt, n) => {
    const [ox, oy, k, w] = st.more[n];
    return flat ? { pt: plus([ox, oy], st.offset[n], w), base: pt, k } : { pt, base: plus([ox, oy], st.offset[n]), k };
  });
  return { st, pts };
}

/** A main stroke's points, paired with logo crescent i (see pairWith). */
function mainStroke(i, centre, opts, orient, layout) {
  const { st, pts } = strokePoints(centre, opts, layout);
  const { from, proto } = pairWith(i, st, orient);
  pts.forEach((p, n) => Object.assign(p, { from: from[n], proto: proto[n] }));
  return pts;
}

/**
 * Splice an extra part's loop into `pts` where the two come closest at rest:
 * out along the seam from that point of `pts` to the loop's, round the loop,
 * and back. `ride(q, anchor)` fills in what each loop point still lacks from
 * the point of `pts` it is seamed to.
 */
function splice(pts, loop, ride = () => ({})) {
  let best = [Infinity, 0, 0];
  pts.forEach((p, j) =>
    loop.forEach((q, m) => {
      const d = dist(p.pt, q.pt);
      if (d < best[0]) best = [d, j, m];
    })
  );
  const [, j, m] = best;
  const anchor = pts[j];
  const ring = [...loop.slice(m), ...loop.slice(0, m)];
  for (const q of ring) Object.assign(q, ride(q, anchor));
  return [...pts.slice(0, j + 1), ...ring, ring[0], anchor, ...pts.slice(j + 1)];
}

/** Splice in a part that grows out of the point it is seamed to: flat, and on its way, all of it sits there. */
const sprout = (pts, loop) => splice(pts, loop, (_, a) => ({ base: a.base, k: a.k, from: a.from, proto: a.proto }));

/** A ring's loop: its outside, then (seamed) its inside the other way round, so it has a hole. */
const ringLoop = (outside, inside) => [...outside, outside[0], ...inside, inside[0]];

/** A screw hole round c. */
function screw(c) {
  const ring = (r) => Array.from({ length: SCREW.pts }, (_, j) => polar(c, r, (360 * j) / SCREW.pts));
  return ringLoop(ring(SCREW.r + SCREW.w / 2), ring(SCREW.r - SCREW.w / 2).reverse()).map((pt) => ({ pt }));
}

/** An upright slit centred on c (a capsule). */
function slit(c) {
  const end = (y, a0) => arc([c[0], y], SLIT.w / 2, a0, a0 + 180, SLIT.pts - 1);
  return [...end(c[1] - SLIT.h, 180), ...end(c[1] + SLIT.h, 0)].map((pt) => ({ pt }));
}

/** A point field as flat [x, y] in whole units: these only steer the travel, where half a unit never shows. */
const steer = (pts, key) => pts.flatMap((p) => [Math.round(p[key][0]), Math.round(p[key][1])]);
/** A point field as flat [x, y] to the builder's own precision, so it matches `pts` wherever it should. */
const exact = (pts, key) => pts.flatMap((p) => [round1(p[key][0]), round1(p[key][1])]);

/**
 * Put a piece's points in the order the builder keeps (see logoOrder) and
 * emit it: the outline for the builder, `meta(pts)` for the runtime.
 */
function emit(i, points, origin, meta) {
  const pts = logoOrder(
    i,
    points.map((p) => p.from)
  ).map((k) => points[k]);
  const from = pts.map((p) => p.from);
  return { outline: pts.map((p) => p.pt), sampled: true, alignBy: () => from, origin, meta: meta(pts) };
}

/** Meta for a box or bridge piece. */
const strokeMeta = (kind, depth) => (pts) => ({
  kind,
  from: steer(pts, "from"),
  proto: steer(pts, "proto"),
  base: exact(pts, "base"),
  k: pts.map((p) => Math.round(p.k * 100) / 100),
  depth,
});

// ---- the box -------------------------------------------------------------------

function box() {
  const backTop = at(plus([F.mx, F.y0], DEPTH), [F.mx, F.y0], 1);
  const lap = { caps: ["lap", "lap"] };
  const L0 = mainStroke(0, [backTop, ...corner(C.tl, 270, 180, 1), ...corner(C.bl, 180, 135, 1), ...corner(C.bl, 135, 90), at([F.mx, F.y1])], lap, { outer: 1 });
  const R0 = mainStroke(1, [backTop, ...corner(C.tr, 270, 315, 1), ...corner(C.tr, 315, 360), ...corner(C.br, 0, 90), at([F.mx, F.y1])], lap, { outer: -1 });
  // L1 and R1 each run right round their half of the front face, so flat they close on it nested inside L0 and
  // R0. Popped, the part of each that runs along the outline (from where the front face's edges meet it) narrows
  // into the outline's ink.
  const under = ([x, y]) => at([x, y], [x, y], 0, UNDER);
  const L1 = mainStroke(
    2,
    [at([F.mx, F.y0]), ...corner(C.tl, 270, 180), ...corner(C.bl, 180, 135), ...turn(C.bl, BOX.r, 135, 90).slice(1).map(under), under([F.mx, F.y1])],
    { caps: ["lap", "butt"], count: 122 },
    { outer: 1 },
    { flat: true }
  );
  const R1 = mainStroke(
    3,
    [at([F.mx, F.y0]), ...corner(C.tr, 270, 315), ...turn(C.tr, BOX.r, 315, 360).slice(1).map(under), ...turn(C.br, BOX.r, 0, 90).map(under), under([F.mx, F.y1])],
    { caps: ["lap", "butt"] },
    { outer: -1 },
    { flat: true }
  );
  // the edge back from the front face's top-left corner, both ends buried; flat, it has no length
  const front = polar(C.tl, BOX.r, 225);
  const edge = strokePoints([at(front), at(plus(front, DEPTH), front, 1)], { caps: ["butt", "butt"], count: 4 }).pts;
  const origin = [F.mx, F.my];
  const meta = strokeMeta("box", DEPTH);
  const seamed = splice(L1, edge, (_, a) => ({ from: a.from, proto: a.proto }));
  return [emit(0, L0, origin, meta), emit(1, R0, origin, meta), emit(2, seamed, origin, meta), emit(3, R1, origin, meta)];
}

// ---- the head bridge -------------------------------------------------------------

function bridge() {
  const top = F.y1 - BRIDGE.top;
  const sy = (top + F.y1) / 2;
  const deep = [-BRIDGE.d, -BRIDGE.d];
  // Flat, the bridge is a narrow block: its corners and sides close in on the middle, its top edge shortening to suit.
  const reach = BRIDGE.x - BRIDGE.r;
  const close = BRIDGE.x * (1 - BRIDGE.narrow);
  const narrow = ([x, y]) => {
    const u = Math.abs(x - F.mx);
    return [F.mx + Math.sign(x - F.mx) * (u <= reach ? (u * (reach - close)) / reach : u - close), y];
  };
  return [-1, 1].map((side) => {
    const i = side < 0 ? 6 : 7;
    const x = (dx) => F.mx + side * dx;
    const c = [x(reach), top + BRIDGE.r];
    const flat = (p) => at(p, narrow(p));
    // the top edge out from the middle, round the corner and down the side to the box's bottom edge
    const main = mainStroke(i, [[x(0), top], ...turn(c, BRIDGE.r, 270, side < 0 ? 180 : 360), [x(BRIDGE.x), F.y1]].map(flat), { caps: ["lap", "butt"], count: 52 }, { outer: side < 0 ? 1 : -1 });
    // the top face's far edge and its side, from the middle (lapped) to the front corner (buried), drawn like the box's;
    // flat, it lies on the top edge
    const slab = [[x(0), top], ...turn(c, BRIDGE.r, 270, 270 + side * 45)].map((p) => at(plus(p, deep), narrow(p), 1));
    slab.push(at(polar(c, BRIDGE.r, 270 + side * 45), narrow(polar(c, BRIDGE.r, 270 + side * 45))));
    const face = strokePoints(side < 0 ? [...slab].reverse() : slab, { caps: side < 0 ? ["butt", "lap"] : ["lap", "butt"], count: 32 }).pts;
    // each point of the top face starts on the point of the main stroke it lies on when flat
    const under = (q) => main.reduce((best, p) => (dist(p.base, q.base) < dist(best.base, q.base) ? p : best));
    let pts = splice(main, face, (q) => ({ from: under(q).from, proto: under(q).proto }));
    pts = sprout(pts, screw([x(SCREW.x), sy]));
    pts = sprout(pts, slit([x(SLIT.x), sy]));
    return emit(i, pts, [F.mx, F.my], strokeMeta("bridge", deep));
  });
}

// ---- the reels -------------------------------------------------------------------

/**
 * A tape crescent round `hub`, bulging toward angle `a` (degrees): its outer
 * arc from the top tip to the bottom tip, then its inner arc back, each point
 * with its share of the way from the top tip (s) and its side (+1 outer).
 */
function pack(hub, a) {
  const { R, thick, span, outer, inner } = PACK;
  const half = span / 2;
  // top tip first: going the short way from it, through a, to the bottom tip
  const dir = Math.sin((a + half) * D2R) < 0 ? 1 : -1;
  const t0 = a + dir * half;
  const out = Array.from({ length: outer }, (_, j) => ({ pt: polar(hub, R, t0 - (dir * span * j) / (outer - 1)), s: j / (outer - 1), side: 1 }));
  // the inner arc: the circle through both tips and the point R × (1 − thick) out along a
  const m = R * (1 - thick);
  const k = (m * m - R * R) / (2 * (m - R * Math.cos(half * D2R)));
  const o = polar(hub, k, a);
  const ri = Math.abs(m - k);
  const angle = (p) => Math.atan2(p[1] - o[1], p[0] - o[0]) / D2R;
  const b0 = angle(out[outer - 1].pt);
  let sweep = angle(out[0].pt) - b0;
  const mid = angle(polar(hub, m, a));
  // through the middle point, not round the far side
  const norm = (v) => ((v % 360) + 360) % 360;
  if (norm(mid - b0) > norm(sweep)) sweep = norm(sweep) - 360;
  else sweep = norm(sweep);
  const back = Array.from({ length: inner }, (_, j) => ({ pt: polar(o, ri, b0 + (sweep * (j + 1)) / (inner + 1)), s: 1 - (j + 1) / (inner + 1), side: -1 }));
  return [...out, ...back];
}

/**
 * The hub: a ring with teeth round its inside, as one loop with a hole. The
 * seam from the ring to the teeth leaves the ring at 0° and lands on the
 * base of the tooth there, at `HUB.base`°; the runtime keeps the teeth
 * turned within a tooth's turn of that (the teeth look the same a tooth on),
 * so the seam never strays more than half a tooth's turn and stays inside
 * the ring's ink.
 */
function hubLoop(hub) {
  const ring = Array.from({ length: HUB.outer }, (_, j) => ({ pt: polar(hub, HUB.r + HUB.w / 2, (360 * j) / HUB.outer), part: 2 }));
  const ri = HUB.r - HUB.w / 2;
  const teeth = [];
  for (let j = 0; j < HUB.teeth; j++) {
    const c = (360 * j) / HUB.teeth;
    teeth.push(polar(hub, ri, c - HUB.base), polar(hub, ri - HUB.depth, c - HUB.tip), polar(hub, ri - HUB.depth, c + HUB.tip), polar(hub, ri, c + HUB.base));
  }
  // round the other way from the ring, starting just past the tooth at 0°
  const inside = [...teeth.slice(4), ...teeth.slice(0, 4)].reverse().map((pt) => ({ pt, part: 3 }));
  return ringLoop(ring, inside);
}

function reels() {
  return [-1, 1].map((side) => {
    const i = side < 0 ? 4 : 5;
    const hub = [F.mx + side * REEL.x, F.my - REEL.y];
    const edges = crescent(i);
    const local = (pt) => [pt[0] - hub[0], pt[1] - hub[1]];
    // crescent A bulges outward like the logo crescent it grows from; B is A mirrored across the hub
    const A = pack(hub, side < 0 ? 180 : 0).map(({ pt, s, side: e }) => {
      const from = e > 0 ? edges.outer(s) : edges.inner(s);
      return { pt, from, part: 0, loc: local(pt) };
    });
    // B starts on A point for point; the hub on the point it is seamed to
    const B = A.map((p) => ({ ...p, pt: [2 * hub[0] - p.pt[0], p.pt[1]], part: 1 }));
    const H = hubLoop(hub).map((p) => ({ ...p, loc: local(p.pt) }));
    const pts = sprout(splice(A, B), H);
    const meta = (ps) => ({ kind: "reel", from: steer(ps, "from"), part: ps.map((p) => p.part), loc: exact(ps, "loc"), R: PACK.R, tooth: 360 / HUB.teeth, seam: HUB.base });
    return emit(i, pts, hub, meta);
  });
}

export default function cassette() {
  const [L0, R0, L1, R1] = box();
  const [L2, R2] = reels();
  const [L3, R3] = bridge();
  return [L0, R0, L1, R1, L2, R2, L3, R3];
}
