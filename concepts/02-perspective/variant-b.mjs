// Variant B — "Logo cone": the logo's four nested ( ) pairs tilted into 3D.
// Each pair becomes one ellipse of the cone, receding along the speaker axis
// to a solid dust cap. Pure logo DNA, read as depth.
import { stroke, swellAt, swell, CX, CY } from "./kit2.mjs";
import { makeView, halves } from "./view3d.mjs";

const RINGS = [
  { r: 1.0, z: 0.0, wn: 62, wf: 40 },
  { r: 0.76, z: -0.16, wn: 44, wf: 28 },
  { r: 0.54, z: -0.3, wn: 32, wf: 20 },
];
function build({ push = 0, grow = 1, yaw = 34, pitch = -18, roll = -6, depth = 1 } = {}) {
  const v = makeView({ yaw, pitch, roll, scale: 236 * grow, centre: [CX - 20, CY + 4] });
  const { near: na, far: fa } = halves(v);
  const over = 4;
  const pieces = [];
  RINGS.forEach(({ r, z, wn, wf }, k) => {
    const zz = z * depth + push * (k / 3);
    pieces.push(stroke(v.circle(r, zz, na[0] - over, na[1] + over), swellAt(wn, 0.5, 0.55)));
    pieces.push(stroke(v.circle(r, zz, fa[0] - over, fa[1] + over), swellAt(wf, 0.5, 0.6)));
  });
  // dust cap: two solid halves of a dome at the bottom of the cone
  const zc = -0.4 * depth + push;
  const rc = 0.3 * (1 + push * 0.3);
  const half = (a) => [...v.circle(rc, zc, a[0] - 2, a[1] + 2, 100), v.P([0, 0, zc])];
  pieces.push(half(na));
  pieces.push(half(fa));
  const o = [CX, CY];
  // logo order: L0 R0 L1 R1 L2 R2 L3 R3 — near halves sit left, far halves right
  return pieces.map((outline) => ({ outline, origin: o }));
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "suck in", pieces: build({ depth: 1.5, grow: 0.95 }) },
    { label: "KICK", pieces: build({ push: 0.75, depth: 0.4, grow: 1.1 }) },
    { label: "rebound", pieces: build({ push: 0.2, depth: 0.9, grow: 1.02 }) },
  ],
};
