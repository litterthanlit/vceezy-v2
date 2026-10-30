import { CX, CY, N } from "../morph-kit.mjs";
import { crescent, logoOrder, pairWith, stroke } from "./strokes.mjs";

/**
 * Cassette, as a refined line icon: flat front view, one stroke weight,
 * true round corners, nothing decorative.
 *
 *   L0 R0  the shell, a rounded rectangle, as "[" and "]" meeting top and
 *          bottom in the middle.
 *   L1 R1  the window round the reels, drawn the same way.
 *   L2 R2  the reels: each a ring with six short teeth round its inside.
 *   L3 R3  the head opening on the bottom edge: a low trapezoid, each half
 *          from the middle of its top, round the corner and down its leg
 *          into the shell's bottom edge.
 *
 * Shell, window and head strokes are paired with the logo crescent each
 * grows from: `from` is where each point starts (on the crescent) and
 * `proto` the stroke laid along the crescent's midline (see ./strokes.mjs),
 * so the runtime can thin each crescent into a stroke where it stands and
 * bend that into place.
 *
 * A reel is one loop: the ring's outer edge round, a seam across the ring's
 * ink, its inner edge (teeth and all) back. Each point says where it is on
 * the ring (`s`, 0..1 from the seam the way the crescent runs), which edge
 * (`side`, +1 outer) and how far its tooth stands off the plain inner edge,
 * in the ring's own frame (`dr` out, `dt` along). The runtime curls the
 * crescent's midline, a circular arc (`arc`: centre x, y, radius, start
 * angle, sweep), into the ring (`ring`: radius, start angle, sweep, half the
 * stroke weight, teeth; centred on the origin) by easing the arc's centre,
 * radius and sweep to the ring's, grows the teeth, and spins
 * the reel by turning `s`; a ring looks the same turned, so only the teeth
 * show it. The seam sits between two teeth, opposite the crescent's middle,
 * so the arc's tips close on it, and the ring laps a little past it.
 */

/** Stroke weight (logo units): ~1.5px in the 90px navbar. */
const W = 22;
/** The shell: width, height, corner radius. */
const SHELL = { w: 620, h: 392, r: 52 };
/** The window: half-width, top and bottom (from the shell's top), corner radius. */
const WINDOW = { x: 236, top: 50, bottom: 258, r: 36 };
/**
 * Reels: hubs' spacing either side of the centre, ring radius (centreline), teeth count, each tooth's tip
 * (centreline radius), and how far (degrees) the ring runs on past its seam: butted exactly, the seam's
 * anti-aliased edges would leave a pale hairline across the ring.
 */
const REEL = { x: 128, R: 60, teeth: 6, tip: 36, lap: 6 };
/** The head: its top's height above the shell's bottom, half-widths at its top and bottom, corner radius. */
const HEAD = { top: 70, x: 150, foot: 186, r: 16 };
/** Points on a reel's outer edge; on each tooth's cap, between its corners. */
const RING_PTS = 36;
const CAP_PTS = 7;

const D2R = Math.PI / 180;
const H = W / 2;
const round1 = (v) => Math.round(v * 10) / 10;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const polar = (c, r, deg) => [c[0] + r * Math.cos(deg * D2R), c[1] + r * Math.sin(deg * D2R)];

const X0 = CX - SHELL.w / 2;
const X1 = CX + SHELL.w / 2;
const Y0 = CY - SHELL.h / 2;
const Y1 = CY + SHELL.h / 2;

/** Points round a corner (centre c, radius r) from a0 to a1 degrees, one per degree. */
const turn = (c, r, a0, a1) => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0)));
  return Array.from({ length: n + 1 }, (_, j) => polar(c, r, a0 + ((a1 - a0) * j) / n));
};

/** A point field as flat [x, y] in whole units: these only steer the travel, where half a unit never shows. */
const steer = (pts, key) => pts.flatMap((p) => [Math.round(p[key][0]), Math.round(p[key][1])]);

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

/** A stroke along `centre`, paired with logo crescent i. */
function piece(i, centre, caps, outer) {
  const st = stroke(centre, W, { caps });
  const { from, proto } = pairWith(i, st, { outer });
  const pts = st.outline.map((pt, n) => ({ pt, from: from[n], proto: proto[n] }));
  return emit(i, pts, [CX, CY], (ps) => ({ kind: "stroke", from: steer(ps, "from"), proto: steer(ps, "proto") }));
}

/** A rounded rectangle's left (side −1) or right half, from its top's middle to its bottom's. */
function half(side, x0, y0, x1, y1, r) {
  const x = side < 0 ? x0 + r : x1 - r;
  const [a, b] = side < 0 ? [270, 180] : [270, 360];
  return [[CX, y0], ...turn([x, y0 + r], r, a, b), ...turn([x, y1 - r], r, b, side < 0 ? 90 : 450)];
}

const frame = (side, x0, y0, x1, y1, r, i) => {
  const centre = [...half(side, x0, y0, x1, y1, r), [CX, y1]];
  return piece(i, centre, ["lap", "lap"], side < 0 ? 1 : -1);
};

function head(side) {
  const top = Y1 - HEAD.top;
  const corner = [CX + side * HEAD.x, top];
  const foot = [CX + side * HEAD.foot, Y1];
  // the leg's direction and the fillet that rounds it off the top edge
  const leg = Math.atan2(foot[1] - corner[1], foot[0] - corner[0]) / D2R;
  const along = side < 0 ? 180 : 0;
  const bend = Math.abs(((leg - along + 540) % 360) - 180);
  const cut = HEAD.r * Math.tan((bend / 2) * D2R);
  const c = [corner[0] - side * cut, top + HEAD.r];
  const centre = [[CX, top], ...turn(c, HEAD.r, 270, 270 + side * bend), foot];
  return piece(side < 0 ? 6 : 7, centre, ["lap", "butt"], side < 0 ? 1 : -1);
}

/** The circle through three points: its centre and radius. */
function circleThrough(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  const sq = (p) => p[0] * p[0] + p[1] * p[1];
  const o = [(sq(a) * (b[1] - c[1]) + sq(b) * (c[1] - a[1]) + sq(c) * (a[1] - b[1])) / d, (sq(a) * (c[0] - b[0]) + sq(b) * (a[0] - c[0]) + sq(c) * (b[0] - a[0])) / d];
  return { o, r: dist(o, a) };
}

const angleOf = (o, p) => Math.atan2(p[1] - o[1], p[0] - o[0]) / D2R;
/** v − ref wrapped into (−180, 180]. */
const wrap = (v) => ((((v + 180) % 360) + 360) % 360) - 180;

function reel(side) {
  const i = side < 0 ? 4 : 5;
  const hub = [CX + side * REEL.x, Y0 + (WINDOW.top + WINDOW.bottom) / 2];
  // the crescent's midline as a circular arc, from its top tip (s = 0) to its bottom tip, the way the stroke runs
  const mid = crescent(i);
  const trim = H / mid.length;
  const [p0, pm, p1] = [trim, 0.5, 1 - trim].map((u) => mid.at(u));
  const { o, r } = circleThrough(p0, pm, p1);
  const a0 = angleOf(o, p0);
  const am = a0 + wrap(angleOf(o, pm) - a0);
  const span0 = 2 * (am - a0);
  // the ring: its sweep runs the same way, keeping the arc's middle where it is, so the tips close opposite it
  const span1 = Math.sign(span0) * (360 + REEL.lap);
  const a1 = am - span1 / 2;
  const dir = Math.sign(span1);
  const ri = REEL.R - H;
  const at = (s) => a1 + s * span1;

  // the outer edge, seam to seam
  const outer = Array.from({ length: RING_PTS }, (_, j) => ({ s: j / (RING_PTS - 1), side: 1, local: polar([0, 0], REEL.R + H, at(j / (RING_PTS - 1))) }));
  // the inner edge, seam to seam the same way: arcs between the teeth, each tooth in along one side, round its tip and out
  const inner = [];
  const delta = Math.asin(H / ri) / D2R;
  const foot = Math.sqrt(ri * ri - H * H);
  /** n points strictly between angles a and b on the plain inner edge. */
  const gap = (a, b, n) => {
    for (let j = 1; j <= n; j++) {
      const s = (a + ((b - a) * j) / (n + 1) - a1) / span1;
      inner.push({ s, side: -1, local: polar([0, 0], ri, at(s)) });
    }
  };
  const step = 360 / REEL.teeth;
  inner.push({ s: 0, side: -1, local: polar([0, 0], ri, at(0)) });
  for (let t = 0; t < REEL.teeth; t++) {
    const tau = a1 + dir * (step / 2 + t * step);
    gap(t === 0 ? a1 : tau - dir * (step - delta), tau - dir * delta, t === 0 ? 2 : 4);
    const u = polar([0, 0], 1, tau);
    const v = [-u[1], u[0]];
    const sigma = -dir;
    const sideAt = (rho, sg) => [rho * u[0] + sg * H * v[0], rho * u[1] + sg * H * v[1]];
    const tip = [REEL.tip * u[0], REEL.tip * u[1]];
    const cap = Array.from({ length: CAP_PTS }, (_, j) => polar(tip, H, tau + sigma * (90 + (180 * (j + 1)) / (CAP_PTS + 1))));
    const tooth = [sideAt(foot, sigma), sideAt(REEL.tip, sigma), ...cap, sideAt(REEL.tip, -sigma), sideAt(foot, -sigma)];
    // a tooth's points take their place on the ring evenly between its corners, so with no tooth they lie in order along the edge
    const sA = (tau - dir * delta - a1) / span1;
    const sB = (tau + dir * delta - a1) / span1;
    tooth.forEach((local, j) => inner.push({ s: sA + ((sB - sA) * j) / (tooth.length - 1), side: -1, local }));
  }
  gap(a1 + dir * (360 - step / 2 + delta), a1 + span1, 2);
  inner.push({ s: 1, side: -1, local: polar([0, 0], ri, at(1)) });
  if (outer.length + inner.length !== N) throw new Error(`cassette: reel has ${outer.length + inner.length} points, not ${N}`);

  // stroke order: the + edge (left of travel) out, the − edge back; on the left reel that's the outer edge
  const outerIsPlus = side < 0;
  const plus = outerIsPlus ? outer : inner;
  const minus = outerIsPlus ? inner : outer;
  const loop = [...plus, ...[...minus].reverse()];
  const layout = loop.map((p) => [p.s, 0, p.side * (outerIsPlus ? 1 : -1)]);
  const { from, proto } = pairWith(i, { layout, w: W }, { outer: outerIsPlus ? 1 : -1 });

  const s5 = (v) => Math.round(v * 1e5) / 1e5;
  const pts = loop.map((p, n) => {
    const s = s5(p.s);
    const phi = at(s) * D2R;
    const u = [Math.cos(phi), Math.sin(phi)];
    const base = REEL.R + p.side * H;
    const d = [p.local[0] - base * u[0], p.local[1] - base * u[1]];
    const dr = round1(d[0] * u[0] + d[1] * u[1]);
    const dt = round1(-d[0] * u[1] + d[1] * u[0]);
    // the rest point as the runtime rebuilds it, from the rounded values it is given
    const pt = [hub[0] + (base + dr) * u[0] - dt * u[1], hub[1] + (base + dr) * u[1] + dt * u[0]];
    return { pt, from: from[n], proto: proto[n], s, side: p.side, dr, dt };
  });
  const meta = (ps) => ({
    kind: "reel",
    from: steer(ps, "from"),
    proto: steer(ps, "proto"),
    s: ps.map((p) => p.s),
    side: ps.map((p) => p.side),
    tooth: ps.flatMap((p) => [p.dr, p.dt]),
    arc: [round1(o[0]), round1(o[1]), round1(r), s5(a0), s5(span0)],
    ring: [REEL.R, s5(a1), span1, H, REEL.teeth],
  });
  return emit(i, pts, hub, meta);
}

export default function cassette() {
  const win = [CX - WINDOW.x, Y0 + WINDOW.top, CX + WINDOW.x, Y0 + WINDOW.bottom, WINDOW.r];
  return [
    frame(-1, X0, Y0, X1, Y1, SHELL.r, 0),
    frame(1, X0, Y0, X1, Y1, SHELL.r, 1),
    frame(-1, ...win, 2),
    frame(1, ...win, 3),
    reel(-1),
    reel(1),
    head(-1),
    head(1),
  ];
}
