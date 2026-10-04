// Variant C — "Wing flange": a driver on a wide mounting plate with two
// screw ears (horn-plate silhouette) so it uses the logo's wide canvas.
// Radial mapping: outer logo arcs → flange halves, next → ear screws,
// next → surround halves, innermost → cap halves.
import { C, CX, CY, brush, swell, arc, disc, transform, vortex } from "./lib.mjs";

const R = 222; // flange round part (centreline)
const EAR_D = 368; // ear centre offset from CX
const EAR_A = 78; // ear radius (centreline)
const FL_W = 38;
const SCREW = 24;
const SUR_R = 136;
const CAP_R = 54;

const bez = (p0, p1, p2, p3, n = 40) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [0, 1].map((d) => u * u * u * p0[d] + 3 * u * u * t * p1[d] + 3 * u * t * t * p2[d] + t * t * t * p3[d]);
  });
const pol = (c, r, deg) => [c[0] + r * Math.cos((deg * Math.PI) / 180), c[1] + r * Math.sin((deg * Math.PI) / 180)];
const tan = (deg, dir) => [Math.sin((deg * Math.PI) / 180) * dir, -Math.cos((deg * Math.PI) / 180) * dir]; // dir=+1: decreasing angle

/** Left flange half centreline: top centre → round part → ear → round part → bottom centre. */
function flangeLeft() {
  const E = [CX - EAR_D, CY];
  const m0 = 208; // where the round part leaves for the ear (deg)
  const e0 = 292; // where we join the ear (deg on ear circle)
  const h = 70;
  const A = arc(C, R, 268, m0, 120);
  const pA = pol(C, R, m0);
  const tA = tan(m0, 1);
  const pE = pol(E, EAR_A, e0);
  const tE = tan(e0, 1);
  const n1 = bez(pA, [pA[0] + tA[0] * h, pA[1] + tA[1] * h], [pE[0] - tE[0] * h, pE[1] - tE[1] * h], pE);
  const ear = arc(E, EAR_A, e0, 360 - e0 + 0, 120).map(([x, y]) => [x, y]); // e0 → (360-e0) going down through 180
  const earPts = arc(E, EAR_A, e0, 360 - e0 - 360 + 360 - (e0 - (360 - e0)) + (e0 - (360 - e0)), 2); // unused guard
  void ear; void earPts;
  const earArc = arc(E, EAR_A, e0, 360 - e0 - 0, 120);
  const pE2 = pol(E, EAR_A, 360 - e0);
  const tE2 = tan(360 - e0, 1);
  const pB = pol(C, R, 360 - m0);
  const tB = tan(360 - m0, 1);
  const n2 = bez(pE2, [pE2[0] + tE2[0] * h, pE2[1] + tE2[1] * h], [pB[0] - tB[0] * h, pB[1] - tB[1] * h], pB);
  const B = arc(C, R, 360 - m0, 92, 120);
  return [...A, ...n1.slice(1), ...earArc.slice(1), ...n2.slice(1), ...B.slice(1)];
}

const flange = (side) => {
  const L = brush(flangeLeft(), swell(FL_W, 0, 0.3));
  return side < 0 ? L : L.map(([x, y]) => [2 * CX - x, y]);
};

/** Half of the surround: a heavy arc facing `side`, thin tips hidden in the other half. */
const surHalf = (r, side, w) => brush(arc(C, r, side - 100, side + 100, 160), (s) => w * Math.min(1, s / 0.07, (1 - s) / 0.07) ** 0.55);
const capHalf = (r, side) => arc(C, r, side - 96, side + 96, 120);

function build(k = {}) {
  const fr = { origin: C, scale: k.frame ?? 1, rotate: k.rot ?? 0 };
  const sq = k.sq ?? [1, 1];
  const sw = { origin: C, scaleX: sq[0], scaleY: sq[1] };
  const r = k.rattle ?? 0;
  const p = new Array(8);
  p[0] = { outline: transform(flange(-1), fr), origin: C, meta: { role: "frame" } };
  p[1] = { outline: transform(flange(1), fr), origin: C, meta: { role: "frame" } };
  p[2] = { outline: transform(disc([CX - EAR_D, CY], SCREW * (k.screw ?? 1)), { ...fr, dx: -6 * r, dy: -8 * r }), origin: C, meta: { role: "screw" } };
  p[3] = { outline: transform(disc([CX + EAR_D, CY], SCREW * (k.screw ?? 1)), { ...fr, dx: 6 * r, dy: 7 * r }), origin: C, meta: { role: "screw" } };
  p[4] = { outline: transform(surHalf(SUR_R * (k.sur ?? 1), 180, 58 * (k.surW ?? 1)), sw), origin: C, meta: { role: "surround" } };
  p[5] = { outline: transform(surHalf(SUR_R * (k.sur ?? 1), 0, 58 * (k.surW ?? 1)), sw), origin: C, meta: { role: "surround" } };
  p[6] = { outline: transform(capHalf(CAP_R * (k.cap ?? 1), 180), sw), origin: C, meta: { role: "cap" } };
  p[7] = { outline: transform(capHalf(CAP_R * (k.cap ?? 1), 0), sw), origin: C, meta: { role: "cap" } };
  return p;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "suck in", pieces: build({ cap: 0.7, sur: 0.9, surW: 0.75, frame: 0.98 }) },
    { label: "KICK", pieces: build({ cap: 1.5, sur: 1.15, surW: 1.3, frame: 1.05, rot: 3, rattle: 1, sq: [1.06, 0.95] }) },
    { label: "rebound", pieces: build({ cap: 0.85, sur: 0.96, surW: 0.9, rot: -1.5, rattle: -0.5, sq: [0.97, 1.03] }) },
  ],
  transit: vortex({ pull: 0.3, twist: 30 }),
};
