import { make } from "./plate.mjs";
const m = make({ n: 2, alpha: 42, S: 240, frame: { t: 0.36, wallGap: 11, wL: 20 }, screw: { d: 0.56, r: 0.11 }, cone: { R: 0.5 } });
export const pieces = m.pieces;
export const stateAt = m.stateAt;
export default m.spec;
