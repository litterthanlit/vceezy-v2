import { pieces, LOOK } from "./concept.mjs";
const v = (label, w = {}) => { const saved = { ...LOOK.wave }; Object.assign(LOOK.wave, w); const ps = pieces({}).map((p) => p.outline); Object.assign(LOOK.wave, saved); return { label, pieces: ps }; };
export default () => [
  v("wc 54/58/62 (now)"),
  v("wc 62/68/72", { wc: [62, 68, 72] }),
  v("wc 68/74/78 base .66", { wc: [68, 74, 78], base: 0.66 }),
  v("wc 62/68/72 base .8", { wc: [62, 68, 72], base: 0.8 }),
];
