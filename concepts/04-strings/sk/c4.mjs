import { make } from "../ring.mjs";
// E rings (3), A rings (3, small), D and G still
export default { pieces: () => make({ strings: [
  { y: 84, amps: [0], ws: [18] },
  { y: 150, amps: [0], ws: [24] },
  { y: 236, amps: [-30, 0, 30], ws: [22, 28, 22] },
  { y: 414, amps: [-100, 0, 100], ws: [34, 44, 34] },
], order: [7, 6, 4, 5, 3, 0, 2, 1] }) };
