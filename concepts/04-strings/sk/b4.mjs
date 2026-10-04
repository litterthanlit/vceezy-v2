// B4 G D still, A rings (2 exposures), E rings (4 exposures: nested logo arcs)
import { CX, CY, brush, swell, plateau, line, bent } from "../lib.mjs";
const X0 = 100, X1 = 1240;
const Y = [100, 168, 250, 404];
export default { pieces: () => {
  const str = (k, w) => brush(line([X0, Y[k]], [X1, Y[k]], 200), plateau(w, 0.035));
  const env = (k, amp, w) => brush(bent([X0, Y[k]], [X1, Y[k]], (s) => amp * Math.sin(Math.PI * s)), swell(w, 0, 0.5));
  const P = new Array(8);
  P[0] = { outline: env(3, -100, 34), origin: [CX, Y[3]] };
  P[1] = { outline: env(3, 100, 34), origin: [CX, Y[3]] };
  P[2] = { outline: env(3, -38, 40), origin: [CX, Y[3]] };
  P[3] = { outline: env(3, 38, 40), origin: [CX, Y[3]] };
  P[4] = { outline: env(2, -16, 26), origin: [CX, Y[2]] };
  P[5] = { outline: env(2, 16, 26), origin: [CX, Y[2]] };
  P[6] = { outline: str(1, 22), origin: [CX, Y[1]] };
  P[7] = { outline: str(0, 17), origin: [CX, Y[0]] };
  return P;
} };
