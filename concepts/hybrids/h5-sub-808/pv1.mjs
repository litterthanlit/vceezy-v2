import { build, P } from "./vA2.mjs";
const v = (label, o) => { const p = { ...P, ...o, wave: { ...P.wave, ...(o.wave || {}) } }; return { label, pieces: Object.values(build(p).parts) }; };
export default () => [
  v("A2 base", {}),
  v("slow: longer, lower", { R: 196, wave: { hs: [235, 275, 320], amps: [100, 92, 62], wc: [66, 58, 42], wj: [0, 36, 28, 0] } }),
  v("giant wave, small sub", { R: 180, wave: { hs: [245, 290, 330], amps: [128, 118, 80], wc: [70, 62, 46], wj: [0, 38, 30, 0] } }),
  v("decay 808 (1st biggest)", { R: 196, wave: { hs: [215, 280, 345], amps: [124, 88, 52], wc: [72, 54, 36], wj: [0, 40, 26, 0] } }),
];
