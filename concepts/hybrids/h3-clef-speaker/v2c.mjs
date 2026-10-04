import { make } from "./core.mjs";
// wide gap: an open speaker
const M = make({ headR: 0.66, hole: { r: 0.42, e: [0.06, 0] }, capGap: 0.1 });
export default { pieces: M.pieces };
