// B3 E string ringing as nested exposures (logo arcs on their side), G D A still; no posts
import { CX, CY, brush, swell, plateau, line, bent } from "../lib.mjs";
const X0 = 110, X1 = 1230;
const Y = [110, 180, 250, 400];
const W = [16, 22, 28];
export default { pieces: () => {
  const str = (k) => brush(line([X0, Y[k]], [X1, Y[k]], 200), plateau(W[k], 0.035));
  const env = (amp, w) => brush(bent([X0, Y[3]], [X1, Y[3]], (s) => amp * Math.sin(Math.PI * s)), swell(w, 0, 0.5));
  const P = new Array(8);
  P[0] = { outline: env(-96, 30), origin: [CX, Y[3]] };
  P[1] = { outline: env(96, 30), origin: [CX, Y[3]] };
  P[2] = { outline: env(-50, 36), origin: [CX, Y[3]] };
  P[3] = { outline: env(50, 36), origin: [CX, Y[3]] };
  P[4] = { outline: env(0, 44), origin: [CX, Y[3]] };
  P[5] = { outline: str(2), origin: [CX, Y[2]] };
  P[6] = { outline: str(1), origin: [CX, Y[1]] };
  P[7] = { outline: str(0), origin: [CX, Y[0]] };
  return P;
} };
