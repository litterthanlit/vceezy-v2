// Variant C — "Headstock": four strings run in parallel from the right, then
// splay out to four tuning posts in a column on the left.
import { CX, CY, brush, line, swell, plateau, disc, roundedPath } from "./lib.mjs";

const W = [18, 24, 31, 40]; // G D A E
const GAP = 74; // spacing along the neck
const POST_GAP = 118; // spacing of the posts
const POST_X = 170;
const BEND_X = 470; // where strings start to splay (the nut)
const END_X = 1250;

function pieces() {
  const P = new Array(8);
  const strings = [0, 1, 2, 3].map((k) => {
    const yN = CY + (k - 1.5) * GAP;
    const yP = CY + (k - 1.5) * POST_GAP;
    const path = roundedPath([[POST_X, yP], [BEND_X, yN], [END_X, yN]], 90);
    return { outline: brush(path, (s) => W[k] * Math.min(1, (1 - s) / 0.08) ** 0.55 * (0.8 + 0.2 * Math.min(1, s / 0.2))), origin: [CX, yN] };
  });
  const posts = [0, 1, 2, 3].map((k) => {
    const yP = CY + (k - 1.5) * POST_GAP;
    return { outline: disc([POST_X, yP], 30 + k * 3), origin: [POST_X, yP] };
  });
  // logo order [L0,R0,L1,R1,L2,R2,L3,R3]
  P[0] = posts[3];
  P[2] = posts[2];
  P[4] = posts[1];
  P[6] = posts[0];
  P[1] = strings[3];
  P[3] = strings[2];
  P[5] = strings[1];
  P[7] = strings[0];
  return P;
}

export default { pieces };
