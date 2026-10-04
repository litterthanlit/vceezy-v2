import { make } from "../ring.mjs";
export default { pieces: () => make({ strings: [
  { y: 92, amps: [0], ws: [18] },
  { y: 162, amps: [-9, 9], ws: [22, 22] },
  { y: 246, amps: [-26, 26], ws: [28, 28] },
  { y: 412, amps: [-90, 0, 90], ws: [32, 42, 32] },
], order: [7, 6, 3, 4, 5, 0, 2, 1] }) };
