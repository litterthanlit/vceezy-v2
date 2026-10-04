import { make, BASE } from "./v0.mjs";
import { C, polar, disc, arcStroke, swellAt } from "./lib.mjs";
import { surround, cap } from "./v0.mjs";
// G: ring of 4 tapered crescents, screws sitting in the gaps at the diagonals (10 parts, look-only)
const ringOfCrescents = (o) => {
  const parts = [];
  const g = o.gGap; // degrees from each screw centre to the crescent tip
  for (const mid of [0, 90, 180, 270]) parts.push({ outline: arcStroke(o.Rb, mid - 45 + g, mid + 45 - g, swellAt(o.wb, 0.5, o.bPow), { n: 200 }) });
  for (const a of [45, 135, 225, 315]) parts.push({ outline: disc(polar(o.Rb, a), o.lugr) });
  const oo = { ...BASE, ...o };
  parts.push({ outline: surround(oo) }, { outline: cap(oo) });
  return parts;
};
const V = [
  ["A2 bead, crescent cap", { capMode: "crescent", capR: 66, capBite: 0.5, capBiteR: 0.8 }],
  ["B2 satellite tight", { Rb: 218, wb: 26, lugR: 262, lugr: 24, sR: 182, sW: [24, 74] }],
  ["E2 bead, closed, lip-less", { sGap: 0.01, sTip: 0.0001, capR: 58 }],
];
const out = V.map(([label, o]) => ({ label, pieces: make(o).pieces }));
out.push({ label: "G crescent ring + screws in gaps", raw: true, pieces: () => ringOfCrescents({ Rb: 232, wb: 30, bPow: 0.6, gGap: 13, lugr: 22, sR: 188 }) });
out.push({ label: "G2 fatter crescents", raw: true, pieces: () => ringOfCrescents({ Rb: 230, wb: 40, bPow: 0.5, gGap: 12, lugr: 22, sR: 180, sW: [24, 70] }) });
out.push({ label: "G3 + crescent cap", raw: true, pieces: () => ringOfCrescents({ Rb: 230, wb: 36, bPow: 0.5, gGap: 12, lugr: 24, sR: 182, capMode: "crescent", capR: 64, capBite: 0.5, capBiteR: 0.8 }) });
export default out;
