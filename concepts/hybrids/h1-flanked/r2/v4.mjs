import { build, LOOK } from "../refined.mjs";
const M = (o, p) => { const r = structuredClone(o); for (const [k, v] of Object.entries(p)) r[k] = typeof v === "object" && v && !Array.isArray(v) ? { ...r[k], ...v } : v; return r; };
const sh = (dx) => ({ ...LOOK.track, X: LOOK.track.X.map((x) => x + dx) });
const V = [
  ["V0 current", {}],
  ["V1 R214", { ring: { R: 214 }, track: sh(14), cap: { r: 56 } }],
  ["V2 cap64", { cap: { r: 64 } }],
  ["V3 w12/62", { ring: { w: [12, 62] } }],
  ["V4 light 245", { ring: { light: 245 } }],
  ["V5 R214 w14/66 cap60", { ring: { R: 214, w: [14, 66] }, track: sh(14), cap: { r: 60 } }],
];
const out = V.map(([n, p]) => [n, build({}, M(LOOK, p))]);
out.big = 300;
export default out;
