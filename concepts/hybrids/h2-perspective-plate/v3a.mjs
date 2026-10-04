import { make } from "./plate.mjs";
const m = make({ D: 7, S: 214 });
export const pieces = m.pieces;
export const stateAt = m.stateAt;
export default m.spec;
