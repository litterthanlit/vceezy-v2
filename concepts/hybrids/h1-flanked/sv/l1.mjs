import { build, LOOK } from "../concept.mjs";
const o = { ...LOOK, frame: { ...LOOK.frame, w: 20 }, sur: { ...LOOK.sur, w: [14, 66] }, capR: 74 };
export default { pieces: () => build({}, o) };
