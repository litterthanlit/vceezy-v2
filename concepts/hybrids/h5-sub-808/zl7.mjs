import { pieces, POSES, stateAt } from "./concept.mjs";
export default () => [{ pieces: pieces(POSES.kick).map((p) => p.outline) }, { pieces: pieces(POSES.glide).map((p) => p.outline) }, { pieces: pieces(stateAt(0.25)).map((p) => p.outline) }, { pieces: pieces(POSES.inhale).map((p) => p.outline) }];
