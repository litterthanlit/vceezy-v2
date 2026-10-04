import { make } from "../ring.mjs";
export default { pieces: () => make({ strings: [
  { y: 66, amps: [0], ws: [20] },
  { y: 132, amps: [0], ws: [27] },
  { y: 198, amps: [0], ws: [34] },
  { y: 318, amps: [-50, 0, 54, 114, 182], ws: [26, 44, 32, 25, 19], pw: [0.7, 0.5, 0.6, 0.7, 0.8] },
], order: [7, 6, 5, 0, 2, 4, 3, 1] }) };
