import { make } from "./plate.mjs";
const m = make({ D: 5, S: 205 });
export const pieces = m.pieces;
export const stateAt = m.stateAt;
export default m.spec;
