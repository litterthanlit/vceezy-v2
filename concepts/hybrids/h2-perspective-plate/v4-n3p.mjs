import { make } from "./plate.mjs";
const m = make({ n: 3, S: 224, D: 8, screw: { d: 0.63, r: 0.105 }, cone: { R: 0.58 } });
export const pieces = m.pieces;
export const stateAt = m.stateAt;
export default m.spec;
