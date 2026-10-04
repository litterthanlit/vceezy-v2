import { logoOutlines, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
export default { pieces: () => logoOutlines().map((o) => ({ outline: o, origin: [CX, CY] })) };
