import { make } from "../ring.mjs";
export default { pieces: () => make({ strings: [
  { y: 66, amps: [0], ws: [20] },
  { y: 132, amps: [0], ws: [27] },
  { y: 198, amps: [0], ws: [34] },
  { y: 384, amps: [-116, -58, 0, 58, 116], ws: [24, 32, 44, 32, 24], pw: [0.75, 0.65, 0.5, 0.65, 0.75] },
], order: [7, 6, 5, 0, 2, 4, 3, 1] }) };
