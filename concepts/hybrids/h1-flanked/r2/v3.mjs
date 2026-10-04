import { build, LOOK } from "../refined.mjs";
const M = (o, p) => { const r = structuredClone(o); for (const [k, v] of Object.entries(p)) r[k] = typeof v === "object" && v && !Array.isArray(v) ? { ...r[k], ...v } : v; return r; };
const V = [
  ["E1 enso", {}],
  ["E2 pass30 ov60", { ring: { pass: 30, ov: 60, tipLen: 90 } }],
  ["E3 w16/70 cap50", { ring: { w: [16, 70] }, cap: { r: 50 } }],
];
export default V.map(([n, p]) => [n, build({}, M(LOOK, p))]);
