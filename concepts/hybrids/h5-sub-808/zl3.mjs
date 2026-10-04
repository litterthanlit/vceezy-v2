import { pieces, stateAt } from "./concept.mjs";
export default () => [0.33, 0.42].map((t) => ({ pieces: pieces(stateAt(t)).map((p) => p.outline) }));
