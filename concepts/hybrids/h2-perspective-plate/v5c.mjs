import { make } from "./plate.mjs";
const m = make({ n: 3.6, alpha: 48, ax: 1.14, S: 236, screw: { d: 0.62, r: 0.12, dx: 1.06 }, cone: { R: 0.56 } });
export const pieces = m.pieces;
export const stateAt = m.stateAt;
export default m.spec;
