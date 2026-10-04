import { make } from "./plate.mjs";
const m = make({ n: 3.4, alpha: 42, S: 232, frame: { t: 0.36, wallGap: 11, wL: 20 }, screw: { d: 0.62, r: 0.12 }, cone: { R: 0.55 } });
export const pieces = m.pieces;
export const stateAt = m.stateAt;
export default m.spec;
