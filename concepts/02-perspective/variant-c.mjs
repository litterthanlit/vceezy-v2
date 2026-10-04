// Variant C — "Hero tilt": a true 3/4 product view of a driver (yaw + pitch),
// built from projected circles: heavy front lip, thin far lip with the frame's
// thickness behind it, cone ridges receding to an off-centre dust cap, and the
// magnet peeking out behind.
import { stroke, swellAt, CX, CY } from "./kit2.mjs";
import { makeView, halves } from "./view3d.mjs";

export function build({ push = 0, grow = 1, recoil = 0, yaw = 40, pitch = -16, roll = -6, centre = [CX - 40, CY + 4] } = {}) {
  const v = makeView({ yaw, pitch, roll, scale: 218 * grow, centre });
  const { near, far } = halves(v);
  const zr = recoil; // whole driver shifts back along its axis on recoil
  const arcOn = (r, z, [a0, a1], trim = 0) => v.circle(r, z + zr, a0 + trim, a1 - trim);
  const rimNear = stroke(arcOn(1, 0, near, -5), swellAt(64, 0.5, 0.55));
  const rimFar = stroke(arcOn(1, 0, far, -5), swellAt(28, 0.5, 0.6));
  const frame = stroke(arcOn(1.0, -0.16, far, 4), swellAt(30, 0.5, 0.6));
  const sur = stroke(arcOn(0.8, 0.02 + push * 0.15, near, 14), swellAt(28, 0.5, 0.6));
  const ridge1 = stroke(arcOn(0.62, -0.1 + push * 0.5, near, 26), swellAt(18, 0.5, 0.6));
  const ridge2 = stroke(arcOn(0.46, -0.2 + push * 0.8, near, 36), swellAt(12, 0.5, 0.6));
  const zc = -0.28 + push;
  const cap = v.circle(0.3 * (1 + push * 0.35), zc + zr, 0, 360, 220).slice(0, -1);
  // magnet: back cylinder, only its far side shows past the frame
  const rM = 0.46;
  const mag = [...v.circle(rM, -0.5 + zr, far[0], far[1], 120), ...v.circle(rM, -0.92 + zr, far[1], far[0], 120)];
  const o = [CX, CY];
  return [
    { outline: rimNear, origin: o }, // L0
    { outline: mag, origin: o }, // R0
    { outline: sur, origin: o }, // L1
    { outline: frame, origin: o }, // R1
    { outline: ridge1, origin: o }, // L2
    { outline: rimFar, origin: o }, // R2
    { outline: ridge2, origin: o }, // L3
    { outline: cap, origin: o }, // R3
  ];
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "suck in", pieces: build({ push: -0.14, grow: 0.96 }) },
    { label: "KICK", pieces: build({ push: 0.42, grow: 1.1, recoil: -0.08 }) },
    { label: "rebound", pieces: build({ push: 0.1, grow: 1.02 }) },
  ],
};
