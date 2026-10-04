import { make } from "./plate.mjs";
const m = make({ n: 2.5, S: 238, screw: { d: 0.61, r: 0.1 }, cone: { R: 0.57 } });
export const pieces = m.pieces;
export const stateAt = m.stateAt;
export default m.spec;
