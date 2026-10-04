import { pieces, LOOK } from "./concept.mjs";
const v = (w = {}) => { const saved = { ...LOOK.wave }; Object.assign(LOOK.wave, w); const ps = pieces({}).map((p) => p.outline); Object.assign(LOOK.wave, saved); return { pieces: ps }; };
const A = { fat: 0, wc: [52, 66, 72], tipIn: 0.55 };
export default () => [v(A), v({ ...A, tipOut: 0.6, relLen: 0.8 }), v({ ...A, tipOut: 0.6, relLen: 0.8, kr: 0.75, release: 0.65 }), v({ ...A, tipIn: 0.7, tipOut: 0.7, relLen: 0.8, release: 0.65, kr: 0.75 })];
