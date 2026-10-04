import { pieces, POSES, LOOK } from "./concept.mjs";
const v = (label, pose, o, w = {}) => { const saved = { ...LOOK.wave }; Object.assign(LOOK.wave, w); const ps = pieces({ ...POSES[pose], ...o }).map((p) => p.outline); Object.assign(LOOK.wave, saved); return { label, pieces: ps }; };
const W1 = { release: 0.55, relLen: 1.0, kr: 0.62 };
const W2 = { release: 0.55, relLen: 1.0, attack: 0.4, atkLen: 1.2, kr: 0.62 };
export default () => [
  v("kick: rel .55/1.0 kr .62, wmul 1.12", "kick", { lean: 0.1, wmul: 1.12 }, W1),
  v("kick: + attack .4/1.2", "kick", { lean: 0.1, wmul: 1.12 }, W2),
  v("rest W2", "rest", {}, W2),
  v("glide W2", "glide", {}, W2),
];
