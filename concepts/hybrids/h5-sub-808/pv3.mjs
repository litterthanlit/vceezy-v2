import { build, P } from "./vA3.mjs";
const v = (label, o) => { const p = { ...P, ...o, wave: { ...P.wave, ...(o.wave || {}) } }; const r = build(p); const all = Object.values(r.parts).flat(); const xs = all.map(q=>q[0]), ys = all.map(q=>q[1]); return { label: `${label} [${Math.min(...xs).toFixed(0)}-${Math.max(...xs).toFixed(0)}, ${Math.min(...ys).toFixed(0)}-${Math.max(...ys).toFixed(0)}]`, pieces: Object.values(r.parts) }; };
const base = { R: 192, wave: { h0: 190, ratio: 1.24, amps: [104, 94, 62], wc: [68, 60, 44] } };
export default () => [
  v("hairline", base),
  v("seamless", { ...base, wave: { ...base.wave, gap: 0 } }),
  v("seamless, R205 h0 176", { R: 205, wave: { ...base.wave, h0: 176, ratio: 1.27, gap: 0 } }),
  v("seamless, fat .08 decay", { R: 200, wave: { ...base.wave, h0: 180, ratio: 1.28, amps: [112, 90, 56], wc: [74, 60, 40], fat: 0.08, gap: 0 } }),
];
