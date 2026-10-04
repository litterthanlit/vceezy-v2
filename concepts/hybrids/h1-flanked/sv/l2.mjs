import { build, LOOK } from "../concept.mjs";
const o = { ...LOOK, frame: { ...LOOK.frame, w: 18 }, sur: { ...LOOK.sur, w: [12, 60] }, capR: 70, track: { ...LOOK.track, T: [0, 44, 50, 42, 0] } };
export default { pieces: () => build({}, o) };
