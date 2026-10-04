import { build, LOOK } from "../concept.mjs";
const o = { ...LOOK, sur: { ...LOOK.sur, w: [20, 70], light: 240 }, capR: 76 };
export default { pieces: () => build({}, o) };
