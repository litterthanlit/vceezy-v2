import { pieces, LOOK } from "./concept.mjs";
const v = (w = {}) => { const saved = { ...LOOK.wave }; Object.assign(LOOK.wave, w); const ps = pieces({}).map((p) => p.outline); Object.assign(LOOK.wave, saved); return { pieces: ps }; };
export default () => [v({}), v({ kr: 100 }), v({ fat: 0 }), v({ fat: 0, kr: 100 })];
