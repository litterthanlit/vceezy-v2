import { make } from "../ring.mjs";
export default { pieces: () => make({ strings: [
  { y: 96, amps: [0], ws: [18] },
  { y: 164, amps: [0], ws: [24] },
  { y: 244, amps: [-20, 20], ws: [28, 28] },
  { y: 410, amps: [-104, -44, 44, 104], ws: [30, 36, 36, 30] },
], order: [7, 6, 5, 4, 0, 2, 3, 1] }) };
