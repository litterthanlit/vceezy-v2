// Variant A (v2) — "Driver firing air": a 3/4 woofer turned to the left with
// the magnet behind it, and two pressure fronts (perspective-correct rings in
// planes parallel to the face) blasted out of the cone.
import { stroke, swellAt, CX, CY } from "./kit2.mjs";
import { makeView, halves } from "./view3d.mjs";

export function build({ push = 0, grow = 1, recoil = 0, air = 0, yaw = 46, pitch = -12, roll = -4 } = {}) {
  const v = makeView({ yaw, pitch, roll, scale: 212 * grow, centre: [CX + 110, CY + 2] });
  const { near, far } = halves(v);
  const zr = recoil;
  const arcOn = (r, z, [a0, a1], trim = 0, zOff = zr) => v.circle(r, z + zOff, a0 + trim, a1 - trim);
  const rimNear = stroke(arcOn(1, 0, near, -5), swellAt(62, 0.5, 0.55));
  const rimFar = stroke(arcOn(1, 0, far, -5), swellAt(30, 0.5, 0.6));
  const sur = stroke(arcOn(0.78, 0.02 + push * 0.15, near, 16), swellAt(28, 0.5, 0.6));
  const ridge = stroke(arcOn(0.56, -0.14 + push * 0.6, near, 30), swellAt(16, 0.5, 0.6));
  const zc = -0.28 + push;
  const cap = v.circle(0.3 * (1 + push * 0.35), zc + zr, 0, 360, 220).slice(0, -1);
  const rM = 0.5;
  const mag = [...v.circle(rM, -0.5 + zr, far[0], far[1], 120), ...v.circle(rM, -0.95 + zr, far[1], far[0], 120)];
  // air: rings in front of the face, travelling along the axis
  const w1 = stroke(arcOn(1.08 + air * 0.25, 0.62 + air * 0.5, near, 34, 0), swellAt(40, 0.5, 0.6));
  const w2 = stroke(arcOn(1.2 + air * 0.4, 1.22 + air * 0.9, near, 44, 0), swellAt(32, 0.5, 0.6));
  const o = [CX, CY];
  return [
    { outline: w2, origin: o }, // L0
    { outline: mag, origin: o }, // R0
    { outline: w1, origin: o }, // L1
    { outline: rimFar, origin: o }, // R1
    { outline: rimNear, origin: o }, // L2
    { outline: cap, origin: o }, // R2
    { outline: sur, origin: o }, // L3
    { outline: ridge, origin: o }, // R3
  ];
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "suck in", pieces: build({ push: -0.14, grow: 0.96, air: -0.35 }) },
    { label: "KICK", pieces: build({ push: 0.42, grow: 1.08, recoil: -0.1, air: 0.5 }) },
    { label: "rebound", pieces: build({ push: 0.08, grow: 1.02, air: 0.9 }) },
  ],
};
