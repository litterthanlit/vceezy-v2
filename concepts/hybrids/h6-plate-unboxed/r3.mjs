import { BASE, surround, cap } from "./v0.mjs";
import { polar, disc, arcStroke, swellAt } from "./lib.mjs";
const ring = (o, mids, extra = {}) => {
  const parts = [];
  for (const mid of mids) {
    const big = mid === 0 || mid === 180;
    const w = big ? o.wb : o.wb2 ?? o.wb;
    parts.push({ outline: arcStroke(o.Rb, mid - 45 + o.gGap, mid + 45 - o.gGap, swellAt(w, 0.5, o.bPow), { n: 200 }) });
  }
  for (const a of [45, 135, 225, 315]) parts.push({ outline: disc(polar(o.lugR ?? o.Rb, a), o.lugr) });
  const oo = { ...BASE, ...o };
  parts.push({ outline: surround(oo) }, { outline: cap(oo) });
  return parts;
};
const V = [
  ["G2 (ref)", [0, 90, 180, 270], { Rb: 230, wb: 40, bPow: 0.5, gGap: 12, lugr: 22, sR: 180, sW: [24, 70] }],
  ["G4 sides heavy, top/bot light", [0, 90, 180, 270], { Rb: 230, wb: 44, wb2: 26, bPow: 0.5, gGap: 12, lugr: 23, sR: 180, sW: [24, 70] }],
  ["H ( ) only", [0, 180], { Rb: 230, wb: 42, bPow: 0.5, gGap: 12, lugr: 23, sR: 180, sW: [24, 70] }],
  ["G5 tighter gaps, bigger screws", [0, 90, 180, 270], { Rb: 232, wb: 38, bPow: 0.5, gGap: 10.5, lugr: 25, sR: 182, sW: [24, 72] }],
  ["G6 closed surround", [0, 90, 180, 270], { Rb: 230, wb: 40, bPow: 0.5, gGap: 12, lugr: 22, sR: 180, sW: [26, 70], sGap: 0.01, sTip: 0.0001 }],
  ["G7 bigger cap", [0, 90, 180, 270], { Rb: 230, wb: 40, bPow: 0.5, gGap: 12, lugr: 22, sR: 182, sW: [22, 64], capR: 72 }],
];
export default V.map(([label, mids, o]) => ({ label, raw: true, pieces: () => ring({ ...BASE, ...o }, mids) }));
