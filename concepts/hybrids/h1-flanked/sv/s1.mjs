import { build, LOOK } from "../concept.mjs";
const o = { ...LOOK, sur: { ...LOOK.sur, w: [24, 64], light: 225 }, capR: 72 };
export default { pieces: () => build({}, o) };
