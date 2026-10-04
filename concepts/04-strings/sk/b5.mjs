// B5 like b3, heavier, E 5 exposures, tighter
import { CX, CY, brush, swell, plateau, line, bent } from "../lib.mjs";
const X0 = 100, X1 = 1240;
const Y = [118, 190, 262, 410];
export default { pieces: () => {
  const str = (k, w) => brush(line([X0, Y[k]], [X1, Y[k]], 200), plateau(w, 0.035));
  const env = (amp, w) => brush(bent([X0, Y[3]], [X1, Y[3]], (s) => amp * Math.sin(Math.PI * s)), swell(w, 0, 0.5));
  const P = new Array(8);
  P[0] = { outline: env(-92, 32), origin: [CX, Y[3]] };
  P[1] = { outline: env(92, 32), origin: [CX, Y[3]] };
  P[2] = { outline: env(-46, 38), origin: [CX, Y[3]] };
  P[3] = { outline: env(46, 38), origin: [CX, Y[3]] };
  P[4] = { outline: env(0, 46), origin: [CX, Y[3]] };
  P[5] = { outline: str(2, 32), origin: [CX, Y[2]] };
  P[6] = { outline: str(1, 25), origin: [CX, Y[1]] };
  P[7] = { outline: str(0, 19), origin: [CX, Y[0]] };
  return P;
} };
