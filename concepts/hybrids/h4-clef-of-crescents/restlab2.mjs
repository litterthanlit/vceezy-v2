import { clef } from "./concept.mjs";
const st = { nest: { echo1: 1 }, echoW: { echo1: -0.35 } };
export default { pieces: () => clef.build(st), poses: () => [] };
