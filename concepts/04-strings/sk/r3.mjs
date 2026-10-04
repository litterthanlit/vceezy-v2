// R3 ringing E (3 exposures) + nut and bridge saddles (short, solid)
import { CX, CY, brush, swell, plateau, line, bent, pill } from "../lib.mjs";
const X0 = 150, X1 = 1190;
const Y = [120, 196, 272, 410];
export default { pieces: () => {
  const str = (k, w) => brush(line([X0 - 50, Y[k]], [X1 + 50, Y[k]], 200), plateau(w, 0.03));
  const env = (amp, w) => brush(bent([X0, Y[3]], [X1, Y[3]], (s) => amp * Math.sin(Math.PI * s)), swell(w, 0, 0.5));
  const P = new Array(8);
  P[0] = { outline: env(-78, 32), origin: [CX, Y[3]] };
  P[1] = { outline: env(78, 32), origin: [CX, Y[3]] };
  P[2] = { outline: pill([X0, Y[0] - 20], [X0, Y[3] + 20], 26), origin: [X0, CY] };
  P[3] = { outline: pill([X1, Y[0] - 20], [X1, Y[3] + 20], 26), origin: [X1, CY] };
  P[4] = { outline: brush(line([X0 - 50, Y[3]], [X1 + 50, Y[3]], 200), plateau(44, 0.03)), origin: [CX, Y[3]] };
  P[5] = { outline: str(2, 32), origin: [CX, Y[2]] };
  P[6] = { outline: str(1, 25), origin: [CX, Y[1]] };
  P[7] = { outline: str(0, 19), origin: [CX, Y[0]] };
  return P;
} };
