// D1 lens stack, halves, no hardware
import { CX, CY, brush, line, lensW, bent } from "../lib.mjs";
const Y = [150, 235, 325, 428];
const CORE = [16, 22, 28, 36];
const BELLY = [22, 34, 58, 92];
const X0 = 110, X1 = 1230;
function str(k, half) {
  // full lens, then cut to a half with overlap
  const full = (s) => lensW(BELLY[k], CORE[k], 0.75, 0.03)(s);
  const s0 = half === 0 ? 0 : 0.46, s1 = half === 0 ? 0.54 : 1;
  const a = [X0 + (X1 - X0) * s0, Y[k]], b = [X0 + (X1 - X0) * s1, Y[k]];
  return brush(line(a, b, 160), (u) => {
    const s = s0 + (s1 - s0) * u;
    const inner = half === 0 ? (1 - u) / 0.1 : u / 0.1; // taper hidden in overlap
    return full(s) * Math.min(1, inner) ** 0.5;
  });
}
export default { pieces: () => {
  const P = new Array(8);
  [3, 2, 1, 0].forEach((k, j) => {
    P[j * 2] = { outline: str(k, 0), origin: [CX, Y[k]] };
    P[j * 2 + 1] = { outline: str(k, 1), origin: [CX, Y[k]] };
  });
  return P;
} };
