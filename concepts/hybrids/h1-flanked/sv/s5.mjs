import { build, LOOK } from "../concept.mjs";
const o = { ...LOOK, sur: { ...LOOK.sur, w: [14, 74] }, capR: 76 };
export default { pieces: () => build({}, o) };
