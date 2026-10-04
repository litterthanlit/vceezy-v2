import { build, LOOK } from "../refined.mjs";
const M = (o, p) => { const r = structuredClone(o); for (const [k, v] of Object.entries(p)) r[k] = typeof v === "object" && v && !Array.isArray(v) ? { ...r[k], ...v } : v; return r; };
const tr = (X, rho, a, T) => ({ age: [0, 0.25, 0.75, 0.9, 1], X, rho, a, T });
const V = [
  ["A base", {}],
  ["W fat->thin", { track: tr([232, 272, 360, 404, 440], [215, 190, 300, 330, 350], [28, 50, 40, 36, 30], [0, 70, 34, 26, 0]) }],
  ["W2 + cap62", { track: tr([232, 272, 360, 404, 440], [215, 190, 300, 330, 350], [28, 50, 40, 36, 30], [0, 70, 34, 26, 0]), cap: { r: 62 } }],
  ["W3 ecc 8/84 cap46", { ring: { w: [8, 84] }, cap: { r: 46, shift: 0.6 }, track: tr([232, 272, 360, 404, 440], [215, 190, 300, 330, 350], [28, 50, 40, 36, 30], [0, 70, 34, 26, 0]) }],
  ["W4 R188 ", { ring: { R: 188, w: [10, 70] }, cap: { r: 50 }, track: tr([222, 262, 350, 396, 436], [215, 190, 300, 330, 350], [28, 52, 42, 36, 30], [0, 72, 40, 28, 0]) }],
];
export default V.map(([n, p]) => [n, build({}, M(LOOK, p))]);
