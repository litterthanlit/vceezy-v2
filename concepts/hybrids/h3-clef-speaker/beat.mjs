// what the runtime does across one beat: build(stateAt(t))
import mod, { stateAt } from "./concept.mjs";
export default { pieces: mod.pieces, poses: () => [0.4, 0.47, 0.49, 0.0, 0.015, 0.03, 0.05, 0.08, 0.11, 0.14, 0.17, 0.2, 0.23, 0.28, 0.35].map((t) => ({ label: `t=${t}`, pieces: mod.build(stateAt(t)) })) };
