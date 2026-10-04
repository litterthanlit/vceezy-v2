import { pieces, stateAt } from "./concept.mjs";
export default () => [0.22, 0.25, 0.28, 0.31].map((t) => ({ pieces: pieces(stateAt(t)).map((p) => p.outline) }));
