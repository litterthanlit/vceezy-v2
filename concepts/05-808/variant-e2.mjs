// Variant E2 — "Sub ring-out": nested strands like E, but 1.5 cycles that
// decay: a 3-strand crest, a 3-strand trough, and a long, low 2-strand tail
// as the 808 rings out (one strand drops away — energy bleeding off).
import { CX, CY } from "./lib.mjs";
import { arch } from "./variant-e.mjs";

export const BASE = { a: [215, 245, 300], H: [200, 150, 92], gap: 62, kH: 0.9, W: [[48, 40, 32], [44, 37, 30], [34, 28]], power: 0.6, dy: 10, x0: 0, skew: 0 };

export function build(o = {}) {
  const P = { ...BASE, ...o };
  const ay = CY + P.dy;
  const total = P.a[0] * 2 + P.a[1] * 2 + P.a[2] * 2;
  const left = CX - total / 2 + P.x0;
  const c = [left + P.a[0]];
  c.push(c[0] + P.a[0] + P.a[1]);
  c.push(c[1] + P.a[1] + P.a[2]);
  const o3 = [1, 0, -1].map((k) => k * P.gap);
  const lobes = [
    { k: 0, s: 1, offs: o3, sign: 1 },
    { k: 1, s: -1, offs: o3, sign: -1 },
    { k: 2, s: 1, offs: [o3[0], o3[1]].map((v) => v - P.gap / 2), sign: 1 },
  ];
  const order = [[0, 2, 4], [6, 7, 5], [3, 1]]; // logo pieces: L0 L1 L2 | L3 R3 R2 | R1 R0
  const pieces = new Array(8);
  lobes.forEach((L, li) => {
    L.offs.forEach((off, j) => {
      const ai = P.a[li] + L.s * off;
      const H = (P.H[li] + L.s * off * P.kH * (P.H[li] / P.H[0])) * L.sign;
      const piece = order[li][L.sign > 0 ? j : L.offs.length - 1 - j];
      pieces[piece] = { outline: arch(c[li] - ai, c[li] + ai, H, P.W[li][j], ay, P.power, P.skew), origin: [c[li], ay], meta: { lobe: li, strand: j } };
    });
  });
  return pieces;
}

export default { pieces: () => build() };
