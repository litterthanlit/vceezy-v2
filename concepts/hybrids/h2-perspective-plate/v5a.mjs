import { make } from "./plate.mjs";
const m = make({ n: 3.4, S: 238, screw: { d: 0.6, r: 0.12 }, cone: { R: 0.54 } });
export const pieces = m.pieces;
export const stateAt = m.stateAt;
export default m.spec;
