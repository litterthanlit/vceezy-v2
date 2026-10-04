// R2 ringing E, strings fan (narrow at the nut, left)
import { CX, CY, brush, swell, plateau, bent } from "../lib.mjs";
const X0 = 96, X1 = 1244;
const YR = [96, 176, 256, 418]; // at the bridge (right)
const NARROW = 0.62; // spacing at the nut relative to bridge
const YC = 300;
const yAt = (k, s) => YC + (YR[k] - YC) * (NARROW + (1 - NARROW) * s);
const path = (k, fn) => Array.from({ length: 201 }, (_, i) => { const s = i / 200; return [X0 + (X1 - X0) * s, yAt(k, s) + fn(s)]; });
export default { pieces: () => {
  const str = (k, w) => brush(path(k, () => 0), plateau(w, 0.035));
  const env = (amp, w) => brush(path(3, (s) => amp * Math.sin(Math.PI * s)), swell(w, 0, 0.5));
  const P = new Array(8);
  P[0] = { outline: env(-78, 30), origin: [CX, yAt(3, .5)] };
  P[1] = { outline: env(78, 30), origin: [CX, yAt(3, .5)] };
  P[2] = { outline: env(-39, 36), origin: [CX, yAt(3, .5)] };
  P[3] = { outline: env(39, 36), origin: [CX, yAt(3, .5)] };
  P[4] = { outline: env(0, 46), origin: [CX, yAt(3, .5)] };
  P[5] = { outline: str(2, 32), origin: [CX, yAt(2, .5)] };
  P[6] = { outline: str(1, 25), origin: [CX, yAt(1, .5)] };
  P[7] = { outline: str(0, 19), origin: [CX, yAt(0, .5)] };
  return P;
} };
