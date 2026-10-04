import { build, LOOK } from "../concept.mjs";
const o = { ...LOOK, sur: { ...LOOK.sur, w: [18, 68], light: 225 }, capR: 80 };
export default { pieces: () => build({}, o) };
