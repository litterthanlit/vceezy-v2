import { make } from "../ring.mjs";
// symmetric lens, but the strings sit closer, the lens slimmer and more open
export default { pieces: () => make({ strings: [
  { y: 92, amps: [0], ws: [20] },
  { y: 156, amps: [0], ws: [27] },
  { y: 220, amps: [0], ws: [34] },
  { y: 392, amps: [-104, -50, 0, 50, 104], ws: [22, 28, 44, 28, 22], pw: [0.85, 0.7, 0.5, 0.7, 0.85] },
], order: [7, 6, 5, 0, 2, 4, 3, 1] }) };
