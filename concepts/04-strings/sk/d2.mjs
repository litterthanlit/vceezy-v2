// D2 ( ≡ ) : logo-like crescents as nut/bridge, strings between, A & E double exposure
import { CX, CY, brush, line, swell, plateau, bent, arc } from "../lib.mjs";
const Y = [150, 228, 318, 420];
const W = [16, 22, 28, 36];
const AMP = [0, 0, 30, 52];
const X0 = 250, X1 = 1084;
const cres = (side) => brush(arc([CX, CY], 470, side - 38, side + 38, 160), swell(54, 0, 0.6));
export default { pieces: () => {
  const xl = (y) => CX - Math.sqrt(470 ** 2 - (y - CY) ** 2) + 10;
  const xr = (y) => CX + Math.sqrt(470 ** 2 - (y - CY) ** 2) - 10;
  const str = (k) => brush(line([xl(Y[k]), Y[k]], [xr(Y[k]), Y[k]], 200), plateau(W[k], 0.04));
  const env = (k, dir) => brush(bent([xl(Y[k]), Y[k]], [xr(Y[k]), Y[k]], (s) => dir * AMP[k] * Math.sin(Math.PI * s)), swell(W[k] + 4, 0, 0.5));
  const P = new Array(8);
  P[0] = { outline: cres(180), origin: [CX, CY] };
  P[1] = { outline: cres(0), origin: [CX, CY] };
  P[2] = { outline: env(3, -1), origin: [CX, Y[3]] };
  P[3] = { outline: env(3, 1), origin: [CX, Y[3]] };
  P[4] = { outline: env(2, -1), origin: [CX, Y[2]] };
  P[5] = { outline: env(2, 1), origin: [CX, Y[2]] };
  P[6] = { outline: str(1), origin: [CX, Y[1]] };
  P[7] = { outline: str(0), origin: [CX, Y[0]] };
  return P;
} };
