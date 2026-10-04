// Variant B — 3/4 kick: the drum as a cylinder (front hoop ellipse, back hoop
// peeking out as a crescent, shell rails), standing on spurs, pedal beater
// at the batter side.
import { brush, line, swell, plateau, lopsided, ellArc, movePieces } from "./lib.mjs";

const F = [800, 245];
const B = [505, 245];
const RX = 112;
const RY = 205;

/** A straight mallet: tapered shaft from p0 swelling into a round ball of radius rb at the far end. */
export function mallet(p0, p1, rb, shaftW) {
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const u = [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L];
  const end = [p1[0] + u[0] * rb, p1[1] + u[1] * rb];
  const tot = L + rb;
  return brush(line(p0, end, 600), (s) => {
    const d = s * tot;
    const shaft = shaftW * Math.min(1, (d / (tot * 0.25)) ** 0.6);
    const db = d - L;
    const ball = Math.abs(db) < rb ? 2 * Math.sqrt(rb * rb - db * db) : 0;
    return Math.max(d < L ? shaft : 0, ball);
  });
}

function build({ kick = 0, dy = 0, beaterRot = 0 } = {}) {
  const frontHalf = (side) => brush(ellArc(F, RX * (1 + 0.12 * kick), RY, side - 90 - 20, side + 90 + 20, 180), plateau(46, 0.06));
  const back = brush(ellArc(B, RX, RY, 90, 270, 160), swell(40, 0, 0.5));
  const rail = (y) => brush(line([B[0] - 6, y], [F[0] + 6, y]), swell(26, 0, 0.4));
  const spur = (from, to) => brush(line(from, to, 80), lopsided(34, 0.2, 0.6, 0.9));
  const pivot = [345, 548];
  const a = (beaterRot * Math.PI) / 180;
  const top = [365, 258];
  const v = [top[0] - pivot[0], top[1] - pivot[1]];
  const head = [pivot[0] + v[0] * Math.cos(a) - v[1] * Math.sin(a), pivot[1] + v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  const pieces = [
    { outline: back, origin: B }, // L0
    { outline: frontHalf(0), origin: F }, // R0
    { outline: rail(B[1] - RY), origin: F }, // L1
    { outline: frontHalf(180), origin: F }, // R1
    { outline: mallet(pivot, head, 40, 18), origin: pivot }, // L2
    { outline: rail(B[1] + RY), origin: F }, // R2
    { outline: spur([560, 400], [440, 566]), origin: F }, // L3
    { outline: spur([835, 410], [960, 566]), origin: F }, // R3
  ];
  return dy ? movePieces(pieces, { dy }) : pieces;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "wind-up", pieces: build({ beaterRot: -28 }) },
    { label: "kick", pieces: build({ kick: 1, dy: -28, beaterRot: 6 }) },
    { label: "rebound", pieces: build({ kick: -0.4, beaterRot: -8 }) },
  ],
};
