// H1 headstock 4-in-line: strings + separate posts (posts row on top)
import { CX, CY, brush, line, disc, roundedPath } from "../lib.mjs";
const Y = [196, 258, 322, 390];
const W = [17, 23, 30, 40];
const NUT = 640;
const PX = [560, 435, 310, 185];
const PY = 118;
const R = [30, 32, 34, 37];
export default { pieces: () => {
  const P = new Array(8);
  const strs = [0, 1, 2, 3].map((k) => {
    const path = roundedPath([[PX[k], PY + R[k] * 0.2], [NUT, Y[k]], [1250, Y[k]]], 60);
    return brush(path, (s) => W[k] * Math.min(1, (1 - s) / 0.07) ** 0.55 * Math.min(1, 0.55 + s * 4));
  });
  const posts = [0, 1, 2, 3].map((k) => disc([PX[k], PY], R[k]));
  P[0] = { outline: posts[3], origin: [PX[3], PY] };
  P[2] = { outline: posts[2], origin: [PX[2], PY] };
  P[4] = { outline: posts[1], origin: [PX[1], PY] };
  P[6] = { outline: posts[0], origin: [PX[0], PY] };
  P[1] = { outline: strs[3], origin: [CX, Y[3]] };
  P[3] = { outline: strs[2], origin: [CX, Y[2]] };
  P[5] = { outline: strs[1], origin: [CX, Y[1]] };
  P[7] = { outline: strs[0], origin: [CX, Y[0]] };
  return P;
} };
