import { pieces, POSES, LOOK } from "./concept.mjs";
const v = (label, pose, o, w = {}) => { const saved = { ...LOOK.wave }; Object.assign(LOOK.wave, w); const ps = pieces({ ...POSES[pose], ...o }).map((p) => p.outline); Object.assign(LOOK.wave, saved); return { label, pieces: ps }; };
const W2 = { release: 0.55, relLen: 1.0, attack: 0.4, atkLen: 1.2, kr: 0.62 };
const W3 = { release: 0.55, relLen: 1.0, attack: 0.55, atkLen: 1.4, kr: 0.62 };
export default () => [
  v("W2 kick h0 1.3 r1.1", "kick", { lean: 0.1, wmul: 1.12, h0: 1.3, ratio: 1.1 }, W2),
  v("W3 kick h0 1.3 r1.1", "kick", { lean: 0.1, wmul: 1.12, h0: 1.3, ratio: 1.1 }, W3),
  v("W3 kick phi .85", "kick", { lean: 0.1, wmul: 1.12, h0: 1.25, ratio: 1.12, phi: 0.85 }, W3),
  v("W3 rest", "rest", {}, W3),
];
