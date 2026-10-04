// Variant A — "Plate": a subwoofer front plate. Rounded-square brush frame
// (two halves, tapering to points at top/bottom centre), four corner screws,
// one enso-like brush surround (heavy lower-right, pointed tips meeting
// upper-left: the rubber roll catching light), solid dust cap.
import { C, CX, CY, brush, swell, arc, roundedPath, disc, transform, vortex } from "./lib.mjs";

const S = 232; // frame half-size
const R_CORNER = 92;
const FRAME_W = 40;
const SCREW = 21;
const SCREW_D = 168; // screw offset from centre along each axis
const SUR_R = 158;
const SUR_W = 62;
const CAP_R = 60;
const LIGHT = 225; // degrees: where the surround's tips meet (upper-left)

function frameHalf(side, k = {}) {
  const s = k.s ?? S;
  const g = 26; // gap at top/bottom centre
  const dir = side; // -1 left, +1 right
  const pts = roundedPath(
    [
      [CX + dir * g, CY - s],
      [CX + dir * s, CY - s],
      [CX + dir * s, CY + s],
      [CX + dir * g, CY + s],
    ],
    R_CORNER
  );
  return brush(pts, swell(k.w ?? FRAME_W, 0, 0.32));
}

const surround = (k = {}) =>
  brush(arc(C, k.r ?? SUR_R, LIGHT + (k.spin ?? 0), LIGHT + 360 + (k.spin ?? 0), 240), swell(k.w ?? SUR_W, 0, 0.42));

function build(k = {}) {
  const sq = k.sq ?? [1, 1];
  const fr = { origin: C, scale: k.frame ?? 1, rotate: k.rot ?? 0 };
  const rattle = k.rattle ?? 0;
  const screw = (sx, sy, j) =>
    transform(disc([CX + sx * SCREW_D, CY + sy * SCREW_D], SCREW * (k.screw ?? 1)), { ...fr, dx: rattle * j[0], dy: rattle * j[1] });
  const sur = transform(surround({ r: SUR_R * (k.sur ?? 1), w: SUR_W * (k.surW ?? 1) }), { origin: C, scaleX: sq[0], scaleY: sq[1] });
  const cap = transform(disc(C, CAP_R * (k.cap ?? 1)), { origin: C, scaleX: sq[0], scaleY: sq[1] });
  const pieces = new Array(8);
  pieces[0] = { outline: transform(frameHalf(-1), fr), origin: C, meta: { role: "frame" } }; // L0
  pieces[1] = { outline: transform(frameHalf(1), fr), origin: C, meta: { role: "frame" } }; // R0
  pieces[2] = { outline: screw(-1, -1, [-6, -9]), origin: C, meta: { role: "screw" } }; // L1 → TL
  pieces[3] = { outline: screw(1, -1, [8, -5]), origin: C, meta: { role: "screw" } }; // R1 → TR
  pieces[4] = { outline: screw(-1, 1, [-9, 6]), origin: C, meta: { role: "screw" } }; // L2 → BL
  pieces[5] = { outline: screw(1, 1, [5, 9]), origin: C, meta: { role: "screw" } }; // R2 → BR
  pieces[6] = { outline: sur, origin: C, meta: { role: "surround" } }; // L3
  pieces[7] = { outline: cap, origin: C, meta: { role: "cap" } }; // R3
  return pieces;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "suck in", pieces: build({ cap: 0.72, sur: 0.9, surW: 0.75, frame: 0.98 }) },
    { label: "KICK", pieces: build({ cap: 1.45, sur: 1.14, surW: 1.35, frame: 1.05, rot: 3, rattle: 1, screw: 1.1, sq: [1.06, 0.95] }) },
    { label: "rebound", pieces: build({ cap: 0.85, sur: 0.96, surW: 0.9, frame: 0.99, rot: -1.5, rattle: -0.5, sq: [0.97, 1.03] }) },
  ],
  transit: vortex({ pull: 0.3, twist: 40 }),
};
