import { make } from "./plate.mjs";
const m = make({ n: 2, S: 240, screw: { d: 0.6, r: 0.1 }, cone: { R: 0.56 } });
export const pieces = m.pieces;
export const stateAt = m.stateAt;
export default m.spec;
