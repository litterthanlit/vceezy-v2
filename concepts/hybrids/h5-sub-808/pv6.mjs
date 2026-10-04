import { pieces, POSES, LOOK } from "./concept.mjs";
const k = POSES.kick;
const v = (label, o, w = {}) => { const saved = { ...LOOK.wave }; Object.assign(LOOK.wave, w); const ps = pieces({ ...k, ...o }).map((p) => p.outline); Object.assign(LOOK.wave, saved); return { label, pieces: ps }; };
export default () => [
  v("kick now", {}),
  v("lean 0", { lean: 0 }),
  v("lean 0, phi 0.9", { lean: 0, phi: 0.9 }),
  v("lean .1, attack .5", { lean: 0.1 }, { attack: 0.5 }),
];
