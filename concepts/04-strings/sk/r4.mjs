// R4 ringing E, whole set tilted (dynamic diagonal)
import { CX, CY, brush, swell, plateau, line, bent, transform } from "../lib.mjs";
import base from "./r1.mjs";
export default { pieces: () => base.pieces().map((p) => ({ ...p, outline: transform(p.outline, { origin: [CX, 290], rotate: -7, dy: 0 }) })) };
