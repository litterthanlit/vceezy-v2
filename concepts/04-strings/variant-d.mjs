// Variant D — "Ringing E": G, D, A lie still; the fat E string is caught
// ringing, drawn as five exposures (nested logo-like arcs) between the same
// two anchor points.
import { make } from "./ring.mjs";
export default { pieces: () => make({ strings: [
  { y: 72, amps: [0], ws: [18] },
  { y: 138, amps: [0], ws: [24] },
  { y: 204, amps: [0], ws: [30] },
  { y: 378, amps: [-112, -56, 0, 56, 112], ws: [26, 32, 40, 32, 26] },
], order: [7, 6, 5, 0, 2, 4, 3, 1] }) };
