import { make } from "./v0.mjs";
const V = [
  ["A bead lugs", {}],
  ["B satellite lugs", { Rb: 214, wb: 26, lugR: 266, lugr: 25, sR: 180, sW: [24, 72] }],
  ["C annulus lugs", { Rb: 246, wb: 20, lugR: 202, lugr: 22, sR: 164, sW: [22, 64], capR: 54 }],
  ["D bead + crescent cap", { capMode: "crescent", capR: 66 }],
  ["E bead, closed surround", { sGap: 0.01, sTip: 0.0001 }],
  ["F satellite + crescent cap", { Rb: 214, wb: 26, lugR: 266, lugr: 25, sR: 180, sW: [24, 72], capMode: "crescent", capR: 62 }],
];
export default V.map(([label, o]) => ({ label, pieces: make(o).pieces }));
