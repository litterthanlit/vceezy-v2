import { make } from "./core.mjs";
// 3/4: opening offset toward the dots, heavier surround on the stroke side
const M = make({ headR: 0.64, hole: { r: 0.38, e: [0.13, -0.02] }, capGap: 0.05 });
export default { pieces: M.pieces };
