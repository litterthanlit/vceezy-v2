// the colon across fire values (what the runtime shows between dots and shockwave)
import mod from "./concept.mjs";
export default { pieces: mod.pieces, poses: () => [-0.4, 0, 0.2, 0.4, 0.55, 0.7, 0.8, 0.9, 1, 1.2, 1.4].map((f) => ({ label: `fire=${f}`, pieces: mod.build({ fire: f }) })) };
