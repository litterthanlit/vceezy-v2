import { CX, flattenPath } from "../morph-kit.mjs";
import { CORE7 } from "./core7-traced.mjs";

/**
 * Scratch (high-craft): exact traced diagonally sheared heavy black vinyl
 * disc from the approved brainstorm sheet. Left crescents L0..L3 fuse cleanly
 * into the left vinyl half; right crescents R0..R3 fuse into the right vinyl
 * half. The runtime's transparent mask carves the 6 razor-thin curved white
 * specular groove reflections moving rigidly with each sheared half, plus the
 * exact tilted center spindle dot on the detail layer.
 */

export default function scratch() {
  const s = CORE7.scratch;
  const left = flattenPath(s.leftHalf);
  const right = flattenPath(s.rightHalf);
  return [
    { outline: left, origin: [CX, 288], meta: { side: -1, ring: 0 } },
    { outline: right, origin: [CX, 288], meta: { side: 1, ring: 0 } },
    { outline: left, origin: [CX, 288], meta: { side: -1, ring: 1 } },
    { outline: right, origin: [CX, 288], meta: { side: 1, ring: 1 } },
    { outline: left, origin: [CX, 288], meta: { side: -1, ring: 2 } },
    { outline: right, origin: [CX, 288], meta: { side: 1, ring: 2 } },
    { outline: left, origin: [CX, 288], meta: { side: -1, ring: 3 } },
    { outline: right, origin: [CX, 288], meta: { side: 1, ring: 3 } },
  ];
}
