import { make } from "../ring.mjs";
// order: list position j (strings top→bottom, exposures in listed order) → logo index
export default { pieces: () => make({ strings: [
  { y: 92, amps: [0], ws: [18] },
  { y: 158, amps: [0], ws: [24] },
  { y: 224, amps: [0], ws: [30] },
  { y: 398, amps: [-112, -56, 0, 56, 112], ws: [26, 32, 40, 32, 26] },
], order: [7, 6, 5, 0, 2, 4, 3, 1] }) };
