import { pieces, LOOK, POSES } from "./concept.mjs";
const v = (label, w = {}, st = {}) => { const saved = { ...LOOK.wave }; Object.assign(LOOK.wave, w); const ps = pieces(st).map((p) => p.outline); Object.assign(LOOK.wave, saved); const all = ps.flat(); const ys = all.map(q=>q[1]); return { label: `${label} y ${Math.min(...ys).toFixed(0)}-${Math.max(...ys).toFixed(0)}`, pieces: ps }; };
export default () => [
  v("amps now"),
  v("amps +10%", { amps: [145, 117, 125] }),
  v("amps +18%", { amps: [156, 125, 134], wc: [54, 68, 74] }),
  v("+18% KICK", { amps: [156, 125, 134], wc: [54, 68, 74] }, POSES.kick),
];
