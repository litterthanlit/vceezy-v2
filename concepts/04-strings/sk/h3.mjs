// H3 4-in-line, posts on a rising diagonal, strings fan from the nut
import { CX, CY, brush, disc, roundedPath } from "../lib.mjs";
const GAP = 62;
const Y = [0, 1, 2, 3].map((k) => CY + 40 + (k - 1.5) * GAP);
const W = [17, 23, 30, 40];
const NUT = 640;
const POST = [[540, 150], [410, 120], [280, 98], [150, 86]];
const R = [30, 32, 34, 37];
export default { pieces: () => {
  const strs = [0, 1, 2, 3].map((k) => brush(roundedPath([POST[k], [NUT, Y[k]], [1250, Y[k]]], 70), (s) => W[k] * Math.min(1, (1 - s) / 0.07) ** 0.55 * Math.min(1, 0.6 + s * 4)));
  const posts = [0, 1, 2, 3].map((k) => disc(POST[k], R[k]));
  const P = new Array(8);
  P[0] = { outline: posts[3], origin: POST[3] };
  P[2] = { outline: posts[2], origin: POST[2] };
  P[4] = { outline: posts[1], origin: POST[1] };
  P[6] = { outline: posts[0], origin: POST[0] };
  P[1] = { outline: strs[3], origin: [CX, Y[3]] };
  P[3] = { outline: strs[2], origin: [CX, Y[2]] };
  P[5] = { outline: strs[1], origin: [CX, Y[1]] };
  P[7] = { outline: strs[0], origin: [CX, Y[0]] };
  return P;
} };
