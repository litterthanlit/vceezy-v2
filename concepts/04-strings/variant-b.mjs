// Variant B — "Double exposure": strings between a nut and a bridge. G and D
// lie still; A and E are caught ringing, each drawn as its two displacement
// extremes (two crescents meeting at the anchors) — the logo's own arcs,
// turned on their side.
import { CX, CY, brush, line, swell, plateau, bent } from "./lib.mjs";

const X0 = 150;
const X1 = 1190;
const Y = [128, 206, 300, 418]; // G D A E
const W = [18, 24, 30, 38];
const AMP = [0, 0, 34, 58];

function pieces() {
  const str = (k) => brush(line([X0, Y[k]], [X1, Y[k]], 200), plateau(W[k], 0.04));
  const env = (k, dir) => brush(bent([X0, Y[k]], [X1, Y[k]], (s) => dir * AMP[k] * Math.sin(Math.PI * s)), swell(W[k], 0, 0.55));
  const post = (x) => brush(line([x, 90], [x, 470]), plateau(44, 0.16, 0.6));
  const P = new Array(8);
  P[0] = { outline: env(3, -1), origin: [CX, Y[3]] }; // L0 — E upper
  P[1] = { outline: env(3, 1), origin: [CX, Y[3]] }; // R0 — E lower
  P[2] = { outline: env(2, -1), origin: [CX, Y[2]] }; // L1 — A upper
  P[3] = { outline: env(2, 1), origin: [CX, Y[2]] }; // R1 — A lower
  P[4] = { outline: post(X0), origin: [X0, CY] }; // L2 — nut
  P[5] = { outline: post(X1), origin: [X1, CY] }; // R2 — bridge
  P[6] = { outline: str(1), origin: [CX, Y[1]] }; // L3 — D
  P[7] = { outline: str(0), origin: [CX, Y[0]] }; // R3 — G
  return P;
}

export default { pieces };
