// Brush bass clef — one swelled calligraphic stroke (ball head, curl, long
// hairline tail) plus two dots. The curl is a curvature-integrated (G2) brush
// path: pressed at the ball, light over the arch, full on the down-stroke,
// lifting off into a hairline. It is cut into five seamless crescents so a
// kick can burst it open into the logo's crescent language for a beat.
import { align } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
import { curvatureCurve, polyLength, knots, segmentsBias, disc, displace, T, CX, CY } from "./lib.mjs";

const S = 118; // staff space
// The stroke leaves the ball tangentially: its outer edge starts ON the
// ball's contour at angle PHI (screen-clockwise, 180 = leftmost) heading along
// the contour, and curves less than the ball does, so it peels away smoothly —
// ball and neck read as one teardrop, like a pressed brush pulled upward.
const HEAD_R = 0.54;
const PHI = 195;
const W0 = 0.48; // stroke width where it leaves the ball (in S)
const rad = (d) => (d * Math.PI) / 180;
const START = [(HEAD_R - W0 / 2) * Math.cos(rad(PHI)), (HEAD_R - W0 / 2) * Math.sin(rad(PHI))];
const TH0 = PHI + 90 - 360;
const CURVE = [
  // [length, k0, k1] in S and deg/S — fitted to classic clef landmarks
  [0.9, 18, 55],
  [1.5, 55, 48],
  [1.6, 48, 28],
  [1.6, 28, 22],
  [1.75, 20, 32], // brush lift-off: the hairline flicks up at the very end
];
// width by arc length (in S)
const WIDTH = [
  [0, W0],
  [0.25, W0],
  [1.1, 0.23],
  [1.75, 0.24],
  [2.95, 0.5],
  [3.65, 0.56],
  [4.85, 0.4],
  [6.15, 0.16],
  [7.45, 0],
];
// bias: the swell grows on the outside of the curl (keeps the inner edge round)
const BIAS = [
  [0, 0],
  [1.75, 0],
  [3.15, -0.35],
  [4.55, -0.25],
  [5.95, 0],
];
const CUTS_S = [1.45, 2.85, 4.25, 5.7]; // cut points (in S of arc length)
const DOT = { x: 2.86, y: 0.5, r: 0.21 };

const centroid = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);

function raw({ wobble = 0, burst = 0, head = 1, dots = 0 } = {}) {
  let centre = curvatureCurve([START[0] * S, START[1] * S], TH0, CURVE.map(([l, a, b]) => [l * S, a / S, b / S]), 2);
  const L = polyLength(centre);
  if (wobble) centre = displace(centre, (s) => wobble * S * Math.max(0, s - 0.3) ** 1.7 * 2.4);
  const W = knots(WIDTH.map(([a, w]) => [Math.min(1, (a * S) / L), w * S]));
  const B = knots(BIAS.map(([a, b]) => [Math.min(1, (a * S) / L), b]));
  const f = CUTS_S.map((c) => (c * S) / L);
  const cuts = [[0, f[0]], [f[0], f[1]], [f[1], f[2]], [f[2], f[3]], [f[3], 1]];
  let segs = segmentsBias(centre, W, B, cuts, 0.045);
  const P = [1.15 * S, 0.35 * S]; // burst pivot: the hollow of the curl
  if (burst)
    segs = segs.map((o, k) => {
      if (k === 0) return o; // the rise stays welded to the head (one teardrop)
      const c = centroid(o);
      const v = [c[0] - P[0], c[1] - P[1]];
      const l = Math.hypot(...v) || 1;
      // same throw as the transit's exploded clef; upward throws damped for
      // headroom. Each crescent also pulls in its tips so the gaps open crisp.
      const push = burst * 0.3 * S;
      return T(o, { origin: c, scale: 1 - 0.1 * burst, dx: (v[0] / l) * push, dy: (v[1] / l) * push * (v[1] < 0 ? 0.6 : 1) });
    });
  const [c1, c2, c3, c4, c5] = segs;
  const H = [0, 0];
  const headO = disc(H, HEAD_R * S * head);
  const dx = DOT.x * S + dots * 0.4 * S;
  const dy = DOT.y * S + dots * 0.5 * S;
  const dr = DOT.r * S * (1 + Math.max(0, dots) * 0.2);
  // Mapping = a clockwise vortex: the logo's "(" arcs sweep up and over into
  // the head, rise and arch; its ")" arcs swing down and round into the
  // shoulder, descent and tail. The two innermost arcs shoot straight
  // through the hollow and ball up into the dots.
  return [
    { outline: c2, origin: H, meta: { role: "arch", rot: 90 } }, // L0
    { outline: c5, origin: H, meta: { role: "tail", rot: 70 } }, // R0
    { outline: c1, origin: H, meta: { role: "rise", rot: 15 } }, // L1
    { outline: c4, origin: H, meta: { role: "descent", rot: 40 } }, // R1
    { outline: headO, origin: H, meta: { role: "head", rot: 40 } }, // L2
    { outline: c3, origin: H, meta: { role: "shoulder", rot: -8 } }, // R2
    { outline: disc([dx, dy], dr), origin: H, meta: { role: "dot", slot: 1, rot: 90 } }, // L3
    { outline: disc([dx, -dy], dr), origin: H, meta: { role: "dot", slot: 0, rot: -60 } }, // R3
  ];
}

// centre the rest pose's bounding box on the logo centre
const REST = raw();
const all = REST.flatMap((p) => p.outline);
const bx = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
const by = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
const OFF = [CX - (bx[0] + bx[1]) / 2, CY - (by[0] + by[1]) / 2];

function build({ squash = 1, tilt = 0, lift = 0, ...rest } = {}) {
  const pivot = [CX, CY + 40];
  return raw(rest).map((p) => {
    const moved = T(p.outline, { origin: [0, 0], dx: OFF[0], dy: OFF[1] });
    return {
      ...p,
      origin: [p.origin[0] + OFF[0], p.origin[1] + OFF[1]],
      outline: T(moved, { origin: pivot, scaleY: squash, scaleX: 1 / Math.sqrt(squash), rotate: tilt, dy: lift }),
    };
  });
}

// ---- transit: a clockwise vortex of rigid crescents that lands as an
// exploded clef, then melts and snaps tight (the kick's burst, reversed) ----
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const clamp = (t) => Math.min(1, Math.max(0, t));
const smooth = (a, b, t) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const ROT = REST.map((p) => p.meta.rot);
const STROKE_ORDER = { head: 0, rise: 0.5, arch: 1.5, shoulder: 2.5, descent: 3.5, tail: 4.5, dot: 5 };
const DOTS = new Set(REST.map((p, i) => (p.meta.role === "dot" ? i : -1)).filter((i) => i >= 0));
const VORTEX = [CX - 20, CY - 10]; // swirl centre (logo space)
const BURST_C = [1.15 * S + OFF[0], 0.35 * S + OFF[1]]; // burst pivot (logo space)
const rms = (pts, c) => Math.sqrt(pts.reduce((a, p) => a + (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2, 0) / pts.length);

const dims = (pts) => {
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
};
const rotAbout = (pts, c, deg) => {
  const t = (deg * Math.PI) / 180;
  const cs = Math.cos(t);
  const sn = Math.sin(t);
  return pts.map(([x, y]) => [c[0] + (x - c[0]) * cs - (y - c[1]) * sn, c[1] + (x - c[0]) * sn + (y - c[1]) * cs]);
};

function transit(p, logo, target, i) {
  const ca = centroid(logo);
  const cb = centroid(target);
  // where this piece flies out to on a burst (upward kept shorter: headroom)
  const v = [cb[0] - BURST_C[0], cb[1] - BURST_C[1]];
  const vl = Math.hypot(...v) || 1;
  const bvec = [(v[0] / vl) * 0.3 * S, (v[1] / vl) * 0.3 * S * (v[1] < 0 ? 0.6 : 1)];
  // The flight is one simultaneous vortex; the landing cascades in stroke
  // order (head, rise, arch, shoulder, descent, tail, then the dots pop), so
  // the clef looks written by the brush as the crescents arrive.
  const o = STROKE_ORDER[REST[i].meta.role] * 0.05;
  const burst = 1 - smooth(0.5 + o, 0.75 + o, p); // exploded on arrival, snaps shut in turn
  const t = clamp(p / (0.66 + o * 0.6));
  const e = ease(t);
  // clockwise orbit round VORTEX from ca to the exploded slot
  const end = [cb[0] + bvec[0], cb[1] + bvec[1]];
  const a0 = Math.atan2(ca[1] - VORTEX[1], ca[0] - VORTEX[0]);
  let a1 = Math.atan2(end[1] - VORTEX[1], end[0] - VORTEX[0]);
  while (a1 < a0) a1 += 2 * Math.PI; // force clockwise (screen)
  if (a1 - a0 > 1.5 * Math.PI) a1 -= 2 * Math.PI; // unless absurdly long
  const r0 = Math.hypot(ca[0] - VORTEX[0], ca[1] - VORTEX[1]);
  const r1 = Math.hypot(end[0] - VORTEX[0], end[1] - VORTEX[1]);
  const ang = a0 + (a1 - a0) * e;
  const rad = r0 + (r1 - r0) * easeOut(t);
  // dots skip the vortex: they shoot straight through the curl's hollow
  const c = DOTS.has(i)
    ? [ca[0] + (end[0] - ca[0]) * e, ca[1] + (end[1] - ca[1]) * e]
    : [VORTEX[0] + rad * Math.cos(ang), VORTEX[1] + rad * Math.sin(ang)];
  // rigid crescent, fitted in its final orientation to the target's proportions,
  // then turned back by the rotation still to go
  const turned = rotAbout(logo, ca, ROT[i]);
  const [w0, h0] = dims(turned);
  const [w1, h1] = dims(target);
  const es = easeOut(clamp(p / 0.6));
  const kx = (w1 / w0) ** es;
  const ky = (h1 / h0) ** es;
  const fitted = turned.map(([x, y]) => [ca[0] + (x - ca[0]) * kx, ca[1] + (y - ca[1]) * ky]);
  const rigid = rotAbout(fitted, ca, -ROT[i] * (1 - e)).map(([x, y]) => [x - ca[0] + c[0], y - ca[1] + c[1]]);
  // melt into the (exploded, converging) target piece, re-indexed to the fitted crescent
  const finalRigid = turned.map(([x, y]) => [end[0] + (x - ca[0]) * (w1 / w0), end[1] + (y - ca[1]) * (h1 / h0)]);
  const shifted = target.map(([x, y]) => [x + bvec[0], y + bvec[1]]);
  const order = align(finalRigid, shifted);
  const goal = order.map(([x, y]) => [x - bvec[0] * (1 - burst), y - bvec[1] * (1 - burst)]);
  const b = smooth(0.34 + o, 0.72 + o, p);
  return rigid.map(([x, y], k) => [x + (goal[k][0] - x) * b, y + (goal[k][1] - y) * b]);
}

export { build };
export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "anticipate · coil", pieces: build({ squash: 0.85, wobble: 0.6, dots: -0.3, tilt: -5 }) },
    { label: "kick · burst + fling", pieces: build({ burst: 1.3, head: 1.28, wobble: -0.15, dots: 1.05, tilt: 2 }) },
    { label: "rebound · recoil", pieces: build({ squash: 0.94, wobble: 0.4, dots: 0.3, tilt: -2.5 }) },
  ],
  transit,
};
