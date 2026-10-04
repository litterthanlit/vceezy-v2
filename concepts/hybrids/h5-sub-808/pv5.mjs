import { LOOK, build } from "./concept.mjs";
const v = (label, w) => { const saved = { ...LOOK.wave }; Object.assign(LOOK.wave, w); const ps = Object.values(build({})); Object.assign(LOOK.wave, saved); return { label, pieces: ps }; };
export default () => [
  v("current", {}),
  v("tipIn .4 pow 1", { tipIn: 0.4, tipPow: 1 }),
  v("tipIn .45 pow .9 attack .4", { tipIn: 0.45, tipPow: 0.9, attack: 0.4 }),
  v("tipIn .5 pow .8 attack .3, tipOut .45", { tipIn: 0.5, tipPow: 0.8, attack: 0.3, tipOut: 0.45 }),
];
