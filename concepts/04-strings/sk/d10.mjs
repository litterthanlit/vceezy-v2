// D10 strings + pick: E string pushed by a plectrum, nut/bridge posts
import { CX, CY, brush, line, swell, plateau, bent } from "../lib.mjs";
const X0 = 140, X1 = 1200;
const Y = [140, 222, 304, 392];
const W = [16, 22, 28, 38];
function pick(c, s, rot) {
  // rounded triangle (plectrum), pointing down
  const pts = [];
  const r = (a) => { const t = a; return s * (1 + 0.16 * Math.cos(3 * t)); };
  for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2; const rr = r(a - Math.PI / 2 + Math.PI / 3 * 0); pts.push([c[0] + rr * Math.cos(a + rot), c[1] + rr * 1.05 * Math.sin(a + rot)]); }
  return pts;
}
export default { pieces: () => {
  const str = (k) => brush(line([X0, Y[k]], [X1, Y[k]], 200), plateau(W[k], 0.04));
  const PX = 760;
  const pull = (s) => { const x = X0 + (X1 - X0) * s; const t = (PX - X0) / (X1 - X0); return 46 * (s < t ? s / t : (1 - s) / (1 - t)); };
  const eL = brush(bent([X0, Y[3]], [PX, Y[3] + 46], () => 0, 120), plateau(W[3], 0.06));
  const eR = brush(bent([PX, Y[3] + 46], [X1, Y[3]], () => 0, 120), plateau(W[3], 0.06));
  const post = (x) => brush(line([x, 100], [x, 455]), plateau(42, 0.16, 0.6));
  const P = new Array(8);
  P[0] = { outline: eL, origin: [CX, Y[3]] };
  P[1] = { outline: eR, origin: [CX, Y[3]] };
  P[2] = { outline: str(2), origin: [CX, Y[2]] };
  P[3] = { outline: pick([PX + 20, Y[3] + 10 + 90], 58, Math.PI / 2 + 0.35), origin: [PX, Y[3] + 90] };
  P[4] = { outline: post(X0), origin: [X0, CY] };
  P[5] = { outline: post(X1), origin: [X1, CY] };
  P[6] = { outline: str(1), origin: [CX, Y[1]] };
  P[7] = { outline: str(0), origin: [CX, Y[0]] };
  return P;
} };
