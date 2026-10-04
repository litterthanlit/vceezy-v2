import { build, LOOK } from "../refined.mjs";
const M = (o, p) => { const r = structuredClone(o); for (const [k, v] of Object.entries(p)) r[k] = typeof v === "object" && v && !Array.isArray(v) ? { ...r[k], ...v } : v; return r; };
const T = (T, rho, a) => ({ track: { ...LOOK.track, T, ...(rho ? { rho } : {}), ...(a ? { a } : {}) } });
const V = [
  ["current 52/56", {}],
  ["falloff 58/42", T([0, 58, 42, 28, 0])],
  ["falloff 60/36 flat", T([0, 60, 36, 24, 0], [236, 178, 232, 262, 290], [34, 58, 50, 44, 38])],
  ["falloff 56/46", T([0, 56, 46, 30, 0])],
];
const out = V.map(([n, p]) => [n, build({}, M(LOOK, p))]);
out.big = 340;
export default out;
