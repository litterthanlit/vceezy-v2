import { build, LOOK } from "../refined.mjs";
const M = (o, p) => { const r = structuredClone(o); for (const [k, v] of Object.entries(p)) r[k] = typeof v === "object" && v && !Array.isArray(v) ? { ...r[k], ...v } : v; return r; };
const V = [
  ["A ring", {}],
  ["B ring+tabs", { ring: { tabs: { at: [45, 135, 225, 315], h: 22, hw: 16 } } }],
  ["C gap", { ring: { gap: 26 } }],
  ["D gap+tabs", { ring: { gap: 26, tabs: { at: [45, 135, 315], h: 20, hw: 15 } } }],
];
export default V.map(([n, p]) => [n, build({}, M(LOOK, p))]);
