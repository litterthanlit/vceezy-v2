import { pieces } from "./concept.mjs";
export default () => [{ pieces: pieces().map((p) => p.outline) }];
