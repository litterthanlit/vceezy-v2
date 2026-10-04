// D3 fan: strings converge to a nut on the left, wide at right, bellies; halves
import { CX, CY, brush, line, lensW } from "../lib.mjs";
const X0 = 120, X1 = 1240;
const G0 = 46, G1 = 118;
const CORE = [16, 22, 29, 38];
const BELLY = [20, 30, 48, 76];
const yAt = (k, s) => CY + 10 + (k - 1.5) * (G0 + (G1 - G0) * s);
function str(k, half) {
  const s0 = half === 0 ? 0 : 0.46, s1 = half === 0 ? 0.54 : 1;
  const pts = Array.from({ length: 161 }, (_, i) => { const s = s0 + (s1 - s0) * i / 160; return [X0 + (X1 - X0) * s, yAt(k, s)]; });
  return brush(pts, (u) => { const s = s0 + (s1 - s0) * u; const inner = half === 0 ? (1 - u) / 0.1 : u / 0.1; return lensW(BELLY[k], CORE[k], 0.8, 0.03)(s) * Math.min(1, inner) ** 0.5; });
}
export default { pieces: () => {
  const P = new Array(8);
  [3, 2, 1, 0].forEach((k, j) => { P[j * 2] = { outline: str(k, 0), origin: [CX, yAt(k, .5)] }; P[j * 2 + 1] = { outline: str(k, 1), origin: [CX, yAt(k, .5)] }; });
  return P;
} };
