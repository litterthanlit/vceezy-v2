// R1 ringing E, refined spacing, parallel
import { CX, CY, brush, swell, plateau, line, bent } from "../lib.mjs";
const X0 = 96, X1 = 1244;
const Y = [112, 184, 256, 408];
const AMP = [80, 40];
export default { pieces: () => {
  const str = (k, w) => brush(line([X0, Y[k]], [X1, Y[k]], 200), plateau(w, 0.035));
  const env = (amp, w) => brush(bent([X0, Y[3]], [X1, Y[3]], (s) => amp * Math.sin(Math.PI * s)), swell(w, 0, 0.5));
  const P = new Array(8);
  P[0] = { outline: env(-AMP[0], 30), origin: [CX, Y[3]] };
  P[1] = { outline: env(AMP[0], 30), origin: [CX, Y[3]] };
  P[2] = { outline: env(-AMP[1], 36), origin: [CX, Y[3]] };
  P[3] = { outline: env(AMP[1], 36), origin: [CX, Y[3]] };
  P[4] = { outline: env(0, 46), origin: [CX, Y[3]] };
  P[5] = { outline: str(2, 32), origin: [CX, Y[2]] };
  P[6] = { outline: str(1, 25), origin: [CX, Y[1]] };
  P[7] = { outline: str(0, 19), origin: [CX, Y[0]] };
  return P;
} };
