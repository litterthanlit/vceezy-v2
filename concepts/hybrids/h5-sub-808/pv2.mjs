import { build, P } from "./vA3.mjs";
const v = (label, o) => { const p = { ...P, ...o, wave: { ...P.wave, ...(o.wave || {}) } }; return { label, pieces: Object.values(build(p).parts) }; };
export default () => [
  v("A3 chirp base", {}),
  v("fat 0.08, heavier", { wave: { fat: 0.08, wc: [78, 68, 50] } }),
  v("pure sine, lean fwd", { wave: { fat: 0, lean: 0.18 } }),
  v("bigger sub R220, 808 decay", { R: 220, wave: { h0: 210, ratio: 1.3, amps: [118, 92, 56], wc: [74, 58, 40] } }),
];
