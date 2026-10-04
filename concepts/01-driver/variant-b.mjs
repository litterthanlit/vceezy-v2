// Variant B — "Round basket": a round driver. Brush flange ring in two halves
// (pointed tips at top/bottom), four screws on the diagonals inside the
// flange, stressed surround (thin upper-left / heavy lower-right: the rubber
// roll catching light), solid dust cap. Tests whether a round silhouette plus
// light + screws escapes the bullseye.
import { C, CX, CY, brush, swell, arc, disc, transform, vortex, stressedRing } from "./lib.mjs";

const FL_R = 246;
const FL_W = 40;
const SCREW = 21;
const SCREW_R = 205;
const SUR_R = 140;
const CAP_R = 54;

const flange = (side) => brush(arc(C, FL_R, side - 84, side + 84, 200), swell(FL_W, 0, 0.35));

function build(k = {}) {
  const fr = { origin: C, scale: k.frame ?? 1, rotate: k.rot ?? 0 };
  const sq = k.sq ?? [1, 1];
  const rattle = k.rattle ?? 0;
  const screw = (deg, j) => {
    const a = (deg * Math.PI) / 180;
    return transform(disc([CX + SCREW_R * Math.cos(a), CY + SCREW_R * Math.sin(a)], SCREW * (k.screw ?? 1)), { ...fr, dx: rattle * j[0], dy: rattle * j[1] });
  };
  const sur = transform(stressedRing(C, SUR_R * (k.sur ?? 1), 30 * (k.surW ?? 1), 66 * (k.surW ?? 1)), { origin: C, scaleX: sq[0], scaleY: sq[1] });
  const cap = transform(disc(C, CAP_R * (k.cap ?? 1)), { origin: C, scaleX: sq[0], scaleY: sq[1] });
  const p = new Array(8);
  p[0] = { outline: transform(flange(180), fr), origin: C, meta: { role: "frame" } };
  p[1] = { outline: transform(flange(0), fr), origin: C, meta: { role: "frame" } };
  p[2] = { outline: screw(225, [-7, -7]), origin: C, meta: { role: "screw" } };
  p[3] = { outline: screw(315, [7, -6]), origin: C, meta: { role: "screw" } };
  p[4] = { outline: screw(135, [-8, 6]), origin: C, meta: { role: "screw" } };
  p[5] = { outline: screw(45, [6, 8]), origin: C, meta: { role: "screw" } };
  p[6] = { outline: sur, origin: C, meta: { role: "surround" } };
  p[7] = { outline: cap, origin: C, meta: { role: "cap" } };
  return p;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "suck in", pieces: build({ cap: 0.7, sur: 0.9, surW: 0.75, frame: 0.98 }) },
    { label: "KICK", pieces: build({ cap: 1.5, sur: 1.15, surW: 1.3, frame: 1.05, rot: 4, rattle: 1, sq: [1.06, 0.95] }) },
    { label: "rebound", pieces: build({ cap: 0.85, sur: 0.96, surW: 0.9, rot: -2, rattle: -0.5, sq: [0.97, 1.03] }) },
  ],
  transit: vortex({ pull: 0.3, twist: 40 }),
};
