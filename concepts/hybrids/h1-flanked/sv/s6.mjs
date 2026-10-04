import { build, LOOK } from "../concept.mjs";
const o = { ...LOOK, sur: { ...LOOK.sur, w: [12, 78], light: 232 }, capR: 74 };
export default { pieces: () => build({}, o) };
