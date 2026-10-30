import { CX, N, align, flattenPath, logoPaths, resampleClosed } from "../morph-kit.mjs";

/**
 * Uniform strokes, laid out point by point for the morph builder (`sampled`).
 *
 * A stroke follows a dense centreline at one width w. Its outline is `count`
 * points: the + edge (left of the direction of travel) start → end, the end
 * cap, the − edge end → start, the start cap. Both edges are sampled at the
 * same places along the centreline, spaced by length plus `bend` × turning,
 * so straight runs get a few points and the curves get most of them: the
 * outline stays a crisp polygon at any size.
 *
 * Each end is one of:
 *   round  a half circle (CAP_PTS points), like the waveform's bars
 *   butt   square, for an end buried in another stroke
 *   lap    for two strokes that meet end to end: square, then running on
 *          a few units under the other stroke, bevelled in at 45°. Butted
 *          exactly, their anti-aliased ends would leave a pale hairline
 *          across the join; overlapped at full width, their shared edges
 *          would double up and darken. The bevel overlaps solidly while its
 *          edges leave the other stroke's within about a pixel.
 *
 * Every outline built here winds the same way round, so strokes in one
 * piece that overlap add up rather than cancel.
 *
 * `pairWith` pairs a stroke with the logo crescent it morphs from, point for
 * point: FROM, the crescent's outline itself, and the PROTO, the stroke laid
 * along the crescent's midline. A morph can then thin the crescent into a
 * stroke where it stands and bend that stroke into shape, with every
 * in-between a clean stroke.
 */

/** Points on each round cap (excluding the corners, which belong to the edges). */
const CAP_PTS = 14;
/** How far a lap runs on past the end of its centreline, and so how far in its bevel steps (logo units). */
const LAP = 5;
const CAP_COUNT = { round: CAP_PTS, butt: 0, lap: 2 };

/** Cumulative length + bend × turning along a dense open polyline, and its unit tangents. */
function measure(c, bend) {
  const n = c.length;
  const at = (i) => c[Math.min(Math.max(i, 0), n - 1)];
  const tan = c.map((_, i) => {
    const a = at(i - 1);
    const b = at(i + 1);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  const m = [0];
  for (let i = 1; i < n; i++) {
    const ds = Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
    const t0 = tan[i - 1];
    const t1 = tan[i];
    const turn = Math.abs(Math.atan2(t0[0] * t1[1] - t0[1] * t1[0], t0[0] * t1[0] + t0[1] * t1[1]));
    m.push(m[i - 1] + ds + bend * turn);
  }
  return { m, tan };
}

/** Index j and fraction f where `target` falls on the cumulative measure m (between j − 1 and j). */
function locate(m, target) {
  let j = 1;
  while (j < m.length - 1 && m[j] < target) j++;
  return [j, Math.min(1, Math.max(0, (target - m[j - 1]) / (m[j] - m[j - 1] || 1)))];
}

const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

/**
 * A uniform stroke of width w along `centre` (dense [x, y, ...more][]: any
 * further values ride along the centreline). Returns its outline (exactly
 * `count` points), and its layout: per point [s, a, b], where s is how far
 * along the centreline (0..1 of its length) and the point sits a half widths
 * along the tangent and b across (+1 = the + edge); per point `offset`, its
 * [x, y] from the centreline; and `more`, the centreline's further values
 * interpolated at each point.
 * `caps` is [start, end], each "round" | "butt" | "lap"; `bend` is the
 * spacing (logo units) given to each radian of turning.
 */
export function stroke(centre, w, { caps = ["round", "round"], bend = 120, count = N } = {}) {
  const { m, tan } = measure(centre, bend);
  const total = m[m.length - 1];
  const along = measure(centre, 0).m;
  const length = along[along.length - 1];
  const edge = (count - CAP_COUNT[caps[0]] - CAP_COUNT[caps[1]]) / 2;
  if (!Number.isInteger(edge)) throw new Error(`stroke: caps ${caps} don't leave an even edge of ${count} points`);
  const h = w / 2;
  const at = Array.from({ length: edge }, (_, i) => {
    const [j, f] = locate(m, (total * i) / (edge - 1));
    const t = mix(tan[j - 1], tan[j], f);
    const l = Math.hypot(t[0], t[1]) || 1;
    const more = centre[j].slice(2).map((v, n) => centre[j - 1][n + 2] + (v - centre[j - 1][n + 2]) * f);
    return { p: mix(centre[j - 1], centre[j], f), t: [t[0] / l, t[1] / l], s: (along[j - 1] + (along[j] - along[j - 1]) * f) / length, more };
  });
  const off = ({ p, t, s, more }, a, b) => {
    const o = [h * (a * t[0] - b * t[1]), h * (a * t[1] + b * t[0])];
    return { pt: [p[0] + o[0], p[1] + o[1]], at: [s, a, b], o, more };
  };
  /** The cap at an end, from the + edge round to the − edge; dir = +1 at the end, −1 at the start. */
  const cap = (s, kind, dir) => {
    if (kind === "butt") return [];
    if (kind === "lap") {
      const q = 1 - LAP / h;
      return [off(s, (dir * LAP) / h, dir * q), off(s, (dir * LAP) / h, -dir * q)];
    }
    return Array.from({ length: CAP_PTS }, (_, j) => {
      const th = ((90 - (180 * (j + 1)) / (CAP_PTS + 1)) * Math.PI) / 180;
      return off(s, dir * Math.cos(th), dir * Math.sin(th));
    });
  };
  const pts = [
    ...at.map((s) => off(s, 0, 1)),
    ...cap(at[edge - 1], caps[1], 1),
    ...at.map((s) => off(s, 0, -1)).reverse(),
    ...cap(at[0], caps[0], -1),
  ];
  return { outline: pts.map((q) => q.pt), layout: pts.map((q) => q.at), offset: pts.map((q) => q.o), more: pts.map((q) => q.more), w };
}

/**
 * Logo crescent i (tips at its top and bottom) as functions of u (0 = top
 * tip, 1 = bottom tip): its outer (convex) and inner edges at the same share
 * of their lengths, and its midline between them, with the midline's length.
 */
export function crescent(i) {
  const loop = resampleClosed(flattenPath(logoPaths()[i]), 1024);
  const n = loop.length;
  let top = 0;
  let bottom = 0;
  loop.forEach(([, y], k) => {
    if (y < loop[top][1]) top = k;
    if (y > loop[bottom][1]) bottom = k;
  });
  /** The outline from the top tip to the bottom tip, one way round (+1) or the other (−1), by length. */
  const chain = (dir) => {
    const c = [loop[top]];
    for (let k = top; k !== bottom; ) {
      k = (k + dir + n) % n;
      c.push(loop[k]);
    }
    const cum = measure(c, 0).m;
    return (u) => {
      const [j, f] = locate(cum, u * cum[cum.length - 1]);
      return mix(c[j - 1], c[j], f);
    };
  };
  const a = chain(1);
  const b = chain(-1);
  // the outer edge bulges away from the logo centre
  const reach = (edge) => Math.abs(edge(0.5)[0] - CX);
  const [outer, inner] = reach(a) > reach(b) ? [a, b] : [b, a];
  const at = (u) => mix(outer(u), inner(u), 0.5);
  let length = 0;
  for (let k = 1; k <= 200; k++) length += Math.hypot(at(k / 200)[0] - at((k - 1) / 200)[0], at(k / 200)[1] - at((k - 1) / 200)[1]);
  return { at, outer, inner, length };
}

/**
 * Pair a stroke (from `stroke`) with logo crescent i, which it morphs from.
 * The stroke's start goes to the crescent's top tip (its bottom tip with
 * `flip`), and its + edge to the crescent's outer edge (its inner edge with
 * `outer` −1). Returns `from` and `proto` (see above), point for point with
 * the stroke's outline.
 */
export function pairWith(i, { layout, w }, { flip = false, outer = 1 } = {}) {
  const mid = crescent(i);
  const h = w / 2;
  // The stroke's ends sit half a width in from the tips, so a round cap ends right at the tip.
  const trim = h / mid.length;
  // Tangents are taken over a short span, so the little nub at each logo tip doesn't kink them.
  const span = 0.02;
  /** Midline point at stroke position s, the unit tangent in the stroke's direction of travel, and u. */
  const frame = (s) => {
    const u = trim + (1 - 2 * trim) * (flip ? 1 - s : s);
    const q = mid.at(Math.min(1, u + span));
    const r = mid.at(Math.max(0, u - span));
    const l = (flip ? -1 : 1) * (Math.hypot(q[0] - r[0], q[1] - r[1]) || 1);
    return { p: mid.at(u), t: [(q[0] - r[0]) / l, (q[1] - r[1]) / l], u };
  };
  // The stroke's + side must land on the side of travel it is on in the stroke itself, or the
  // morph would turn the stroke inside out on the way.
  const m = frame(0.5);
  const o = mid.outer(m.u);
  if ((-m.t[1] * (o[0] - m.p[0]) + m.t[0] * (o[1] - m.p[1])) * outer < 0) {
    throw new Error(`pairWith: piece ${i} would turn inside out — check flip / outer`);
  }
  const side = (b) => Math.max(-1, Math.min(1, b));
  // the crescent itself: each point across it from inner to outer edge as the stroke's point is across the stroke
  const from = layout.map(([s, , b]) => {
    const u = flip ? 1 - s : s;
    return mix(mid.inner(u), mid.outer(u), (side(b) * outer + 1) / 2);
  });
  const proto = layout.map(([s, a, b0]) => {
    const { p, t } = frame(s);
    const b = side(b0);
    return [p[0] + h * (a * t[0] - b * t[1]), p[1] + h * (a * t[1] + b * t[0])];
  });
  return { from, proto };
}

/**
 * The order to put a piece's points in so they line up with logo crescent
 * i's, by where they start (`from`): point k of the result comes from point
 * order[k]. The builder aligns by the same rule, so a piece already in this
 * order stays in it, and per-point data in `meta` keeps matching `pts`.
 */
export function logoOrder(i, from) {
  const logo = resampleClosed(flattenPath(logoPaths()[i]));
  return align(
    logo,
    from.map(([x, y], k) => [x, y, k])
  ).map((p) => p[2]);
}
