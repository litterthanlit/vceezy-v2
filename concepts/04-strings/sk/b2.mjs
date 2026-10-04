// B2 double exposure, all four strings, no hardware; anchors implied by converging tips
import { CX, CY, brush, swell, bent } from "../lib.mjs";
const X0 = 120, X1 = 1220;
const Y = [138, 222, 316, 430];
const W = [16, 22, 28, 36];
const AMP = [9, 20, 36, 62];
export default { pieces: () => {
  const env = (k, dir) => brush(bent([X0, Y[k]], [X1, Y[k]], (s) => dir * AMP[k] * Math.sin(Math.PI * s)), swell(W[k], 0, 0.45));
  const P = new Array(8);
  [3, 2, 1, 0].forEach((k, j) => { P[j * 2] = { outline: env(k, -1), origin: [CX, Y[k]] }; P[j * 2 + 1] = { outline: env(k, 1), origin: [CX, Y[k]] }; });
  return P;
} };
