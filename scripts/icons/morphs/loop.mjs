import { flattenPath } from "../morph-kit.mjs";
import { CORE7 } from "./core7-traced.mjs";

/**
 * Loop (high-craft): twin fused tape-spool / stereo-infinity monolith from
 * Nick's approved Direction D pick. Four left crescents magnetically fuse into
 * the plump left circle; four right crescents fuse into the plump right circle.
 * The runtime's transparent mask carves the two exact opposing lunar crescents
 * that counter-orbit smoothly while the stereo orbs breathe left and right.
 */

export default function loop() {
  const l = CORE7.loop;
  const left = flattenPath(l.left);
  const right = flattenPath(l.right);
  const [lx, ly] = l.centerL;
  const [rx, ry] = l.centerR;

  return [
    { outline: left, origin: [lx + 46, ly], meta: { side: -1 } },
    { outline: right, origin: [rx - 46, ry], meta: { side: 1 } },
    { outline: left, origin: [lx + 46, ly], meta: { side: -1 } },
    { outline: right, origin: [rx - 46, ry], meta: { side: 1 } },
    { outline: left, origin: [lx + 46, ly], meta: { side: -1 } },
    { outline: right, origin: [rx - 46, ry], meta: { side: 1 } },
    { outline: left, origin: [lx + 46, ly], meta: { side: -1 } },
    { outline: right, origin: [rx - 46, ry], meta: { side: 1 } },
  ];
}
