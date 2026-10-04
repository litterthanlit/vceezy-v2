import { build, DEFAULTS, solveBasket } from "./concept-g.mjs";
const V = [
  ["light 225 (current)", {}],
  ["light 245", { light: 245 }],
  ["light 205", { light: 205 }],
  ["225, sW 22/64, cap 62", { sW: [22, 64], capR: 62 }],
  ["245, sW 22/64, gap 11", { light: 245, sW: [22, 64], sGap: 11 }],
  ["225, gap 6", { sGap: 6 }],
];
export default V.map(([label, o]) => { const oo = { ...DEFAULTS, ...o }; oo.sol = solveBasket(oo); return { label, pieces: () => build(oo) }; });
