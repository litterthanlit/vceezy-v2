import { CX, CY, N } from "../morph-kit.mjs";

/**
 * Subwoofer: a woofer turned three-quarters toward the right, pushing air.
 * The logo's left crescents become the speaker and its right crescents ")))"
 * become the air it pushes: pressure fronts, ")" crescents like the cone's
 * own shading, launched off its face.
 *
 *   L0       the basket's side wall: a "(" crescent, parted from the rim by a hairline
 *   L1       the rim: an elliptical ring, cut at its far (right) side by a zero-width seam
 *   L2       four screw heads joined by zero-width seams in a ⊏, top right round to bottom right
 *   L3       the cone: its far wall, a ")" lune, joined by a seam to the dust cap
 *   R0 … R3  pressure fronts, oldest (outermost) to youngest
 *
 * The speaker is one small orthographic model: a face of radius S in its own
 * plane, turned TURN degrees about the vertical axis, so circles on it show
 * as ellipses S·cos(TURN) wide and S tall, and depth shows as a shift
 * sideways.
 *
 * Every piece is `sampled`: its 128 points are placed here, so a seam's two
 * passes coincide point for point (no area at any frame, wherever the runtime
 * moves the parts on either side of it) and every corner where a seam meets
 * a loop is a real point. The runtime (src/components/icons/morphs/subwoofer.ts)
 * moves the wall, rim and screws as one rigid body; it rebuilds the cone and
 * the fronts every frame from the numbers in their `meta`, mirroring `lune`,
 * `coneOutline` and `frontOutline` below, and checks in development that its
 * rebuild reproduces these outlines at rest.
 */

const RAD = Math.PI / 180;

/** The speaker, in logo units. */
export const SPEAKER = {
  S: 200, // face radius: the rim's outer edge in its own plane
  turn: 42, // how far the face is turned toward screen right (deg)
  rim: 21, // rim weight in its own plane
  depth: 0.36, // basket depth (× S), seen as the side wall
  gap: 11, // hairline between the side wall and the rim
  screw: { at: 0.53, r: 0.1 }, // head centres at (±at, ±at) on the face, radius (× S)
  cone: { R: 0.5, w: 48, tip: 112 }, // opening radius (× S); the far wall's weight at its middle, and how far round the opening its tips reach (deg from the far side)
  cap: { r: 0.215, sink: 0.17 }, // dust cap radius, and how deep it sits (× S): a sunk cap shows toward the near side
};

/**
 * The air: pressure fronts, each a ")" lune whose edges are arcs of
 * ellipses running `span` degrees either side of its apex. A front's place
 * is e = 0 … 1 of the way out: its apex at x[0] … x[1], its half-height
 * h[0] … h[1] and its bulge (apex to tips, across) bulge[0] … bulge[1], so
 * it leaves as tall as the cone and curved like its shading, and grows
 * taller and flatter as it goes. How it gets there is the runtime's. It
 * leaves at full weight `w` and, over its life u = 0 … 1, thins to nothing
 * as (1 − u) ** thin. At rest the four fronts sit at `rest` [e, u], oldest
 * (R0) first.
 */
export const AIR = {
  x: [662, 1250],
  h: [92, 240],
  bulge: [128, 96],
  span: 78,
  w: 66,
  thin: 0.8,
  rest: [[0.86, 0.78], [0.6, 0.55], [0.33, 0.3], [0.08, 0.06]],
};

// ---- sampling ------------------------------------------------------------------------

/** `n + 1` points on an ellipse from angle a0 to a1 (deg, clockwise on screen from east), ends included. */
const arc = (cx, cy, rx, ry, a0, a1, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (a0 + ((a1 - a0) * i) / n) * RAD;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

/**
 * A ")" lune on the ellipse (x, y, rx, ry): its outer edge is that ellipse
 * from −tip to +tip (deg), its inner edge the same ellipse scaled by s about
 * a centre pulled d toward the near side, chosen so the two edges meet at
 * both tips and lie w apart at the middle — two offset ellipses, the way the
 * logo's crescents are two offset arcs. tip2 is where the inner edge's tips
 * fall on it. Mirrored by the runtime.
 */
export function lune(x, y, rx, ry, w, tip) {
  const ct = Math.cos(tip * RAD);
  const m = ct - 1 + w / rx;
  const s = (ct * ct - 1 - m * m) / (2 * m);
  const d = (s - 1) * rx + w;
  const tip2 = Math.acos((rx * ct + d) / (s * rx)) / RAD;
  return { s, d, tip2 };
}

/** Points on the cone's outline (mirrored by the runtime: same counts, same order). */
const CONE_N = { inner: 14, outer: 57, cap: 41 };
/** Points per edge of a front. */
const FRONT_N = N / 2;

/**
 * The cone: its far wall (a lune on the opening ellipse) and the dust cap,
 * in one outline:  J → inner edge → lower tip → outer edge → upper tip →
 * inner edge → J → seam → D → cap → D → seam back to J, where J is the
 * middle of the lune's inner edge and D the cap's far side, both on the
 * cone's centre line.
 *
 * c = { x, y, rx, ry: the opening; w, tip: the far wall; cx, crx, cry: the cap }
 */
export function coneOutline(c) {
  const { s, d, tip2 } = lune(c.x, c.y, c.rx, c.ry, c.w, c.tip);
  const ix = c.x - d;
  const irx = s * c.rx;
  const iry = s * c.ry;
  const { inner, outer, cap } = CONE_N;
  const pts = [
    ...arc(ix, c.y, irx, iry, 0, tip2, inner), // J → lower tip
    ...arc(c.x, c.y, c.rx, c.ry, c.tip, -c.tip, outer).slice(1, -1),
    ...arc(ix, c.y, irx, iry, -tip2, 0, inner), // upper tip → J
    ...arc(c.cx, c.y, c.crx, c.cry, 0, 360, cap), // D → round the cap → D
  ];
  if (pts.length !== N) throw new Error(`subwoofer: cone has ${pts.length} points, not ${N}`);
  return pts;
}

/**
 * A pressure front at place e, `w` thick, on the centre line y: a lune on
 * the ellipse through its apex and tips. Outer edge tip to tip, then the
 * inner edge back, both evenly spaced round their ellipses.
 */
export function frontOutline(y, e, w) {
  const A = AIR;
  const lerp = ([v0, v1]) => v0 + (v1 - v0) * e;
  const bulge = lerp(A.bulge);
  const a = bulge / (1 - Math.cos(A.span * RAD));
  const b = lerp(A.h) / Math.sin(A.span * RAD);
  const x = lerp(A.x) - a;
  // the lune's edges only meet while it is thinner than its bulge
  w = Math.min(w, 0.8 * bulge);
  const { s, d, tip2 } = lune(x, y, a, b, w, A.span);
  return [...arc(x, y, a, b, -A.span, A.span, FRONT_N), ...arc(x - d, y, s * a, s * b, tip2, -tip2, FRONT_N).slice(1, -1)];
}

// ---- the speaker ----------------------------------------------------------------------

function speaker(F) {
  const { S, turn, rim, depth, gap, screw, cone, cap } = SPEAKER;
  const k = Math.cos(turn * RAD);
  const rx = S * k;
  const [fx, fy] = F;

  // Side wall: the back rim's near half, minus the front rim grown by the hairline.
  const bx = fx - depth * S * Math.sin(turn * RAD);
  const outside = (q) => ((q[0] - fx) / (rx + gap)) ** 2 + ((q[1] - fy) / (S + gap)) ** 2 - 1;
  const onBack = (a) => [bx + rx * Math.cos(a * RAD), fy + S * Math.sin(a * RAD)];
  let lo = 180;
  let hi = 300;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (outside(onBack(m)) > 0) lo = m;
    else hi = m;
  }
  const tipB = (lo + hi) / 2; // upper tip, as an angle on the back rim
  const tq = onBack(tipB);
  const tipG = 360 + Math.atan2((tq[1] - fy) / (S + gap), (tq[0] - fx) / (rx + gap)) / RAD; // ...and on the grown front rim
  const wall = [...arc(bx, fy, rx, S, tipB, 360 - tipB, 64), ...arc(fx, fy, rx + gap, S + gap, 360 - tipG, tipG, 64).slice(1, -1)];

  // Rim: outer edge round from its far side, seam in, inner edge back round, seam out.
  const rim_ = [...arc(fx, fy, rx, S, 0, 360, 64), ...arc(fx, fy, (S - rim) * k, S - rim, 360, 0, 62)];

  // Screws: a ⊏ of heads TR → TL → BL → BR, walked round its outside. Every
  // seam runs straight between two heads' facing points, out and back.
  const hx = screw.at * rx;
  const hy = screw.at * S;
  const head = (sx, sy, a0, a1, n) => arc(fx + sx * hx, fy + sy * hy, screw.r * rx, screw.r * S, a0, a1, n);
  const screws = [
    ...head(1, -1, 180, -180, 30), // TR, all the way round from its west
    ...head(-1, -1, 0, -270, 23), // TL, east round the outside to south
    ...head(-1, 1, 270, 0, 23), // BL, north round the outside to east
    ...head(1, 1, 180, -180, 30), // BR, all the way round from its west
    ...head(-1, 1, 0, -90, 8), // BL, east round the inside to north
    ...head(-1, -1, 90, 0, 8), // TL, south round the inside to east
  ];

  const c = {
    x: fx,
    y: fy,
    rx: cone.R * rx,
    ry: cone.R * S,
    w: cone.w,
    tip: cone.tip,
    cx: fx - cap.sink * S * Math.sin(turn * RAD),
    crx: cap.r * rx,
    cry: cap.r * S,
  };
  return { wall, rim: rim_, screws, hx, hy, cone: coneOutline(c), c, rx };
}

// ---- pieces ---------------------------------------------------------------------------

export default function subwoofer() {
  // The face, left of centre: the air takes the rest of the logo's width.
  const F = [CX - 285, CY];
  const sp = speaker(F);
  const { rest, ...profile } = AIR;
  const front = (j) => {
    const [e, u] = rest[j];
    return {
      outline: frontOutline(F[1], e, AIR.w * (1 - u) ** AIR.thin),
      origin: [AIR.x[0], F[1]],
      sampled: true,
      meta: { role: "air", ...profile, y: F[1], slot: j, e, u },
    };
  };
  const part = (role, outline, extra = {}) => ({
    outline,
    origin: F,
    sampled: true,
    meta: { role, fx: F[0], fy: F[1], frx: sp.rx, fry: SPEAKER.S, ...extra },
  });
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]
  return [
    part("wall", sp.wall),
    front(0),
    part("rim", sp.rim),
    front(1),
    part("screws", sp.screws, { hx: sp.hx, hy: sp.hy }),
    front(2),
    // the innermost "(" rolls half a turn into the far wall ")": line its points up with the cone turned back
    { ...part("cone", sp.cone, sp.c), alignBy: (pts) => pts.map(([x, y]) => [2 * sp.c.x - x, 2 * sp.c.y - y]) },
    front(3),
  ];
}
