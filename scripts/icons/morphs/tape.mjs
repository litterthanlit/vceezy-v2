import { CX, flattenPath } from "../morph-kit.mjs";
import { CORE7 } from "./core7-traced.mjs";

/**
 * Tape (high-craft): exact traced cradled cassette silhouette from the
 * approved brainstorm sheet. Outer & inner crescents weld smoothly into the
 * chunky tilted cassette shell + outer VCEEZY cradle tips, while the runtime's
 * even-odd transparent mask carves the crisp angled window, twin side slits,
 * oval reel hubs, center bridge, and bottom tape-head trapezoid mouth.
 */

export default function tape() {
  const t = CORE7.tape;
  const shellL = flattenPath(t.shellL);
  const shellR = flattenPath(t.shellR);
  const pillL = flattenPath(t.pillL);
  const pillR = flattenPath(t.pillR);

  return [
    { outline: shellL, origin: [CX, 287], meta: { role: "shell", side: -1 } },
    { outline: shellR, origin: [CX, 287], meta: { role: "shell", side: 1 } },
    { outline: shellL, origin: [CX, 287], meta: { role: "shell", side: -1 } },
    { outline: shellR, origin: [CX, 287], meta: { role: "shell", side: 1 } },
    { outline: pillL, origin: [t.leftHub.cx, t.leftHub.cy], meta: { role: "pill", side: -1 } },
    { outline: pillR, origin: [t.rightHub.cx, t.rightHub.cy], meta: { role: "pill", side: 1 } },
    { outline: shellL, origin: [CX, 287], meta: { role: "shell", side: -1 } },
    { outline: shellR, origin: [CX, 287], meta: { role: "shell", side: 1 } },
  ];
}
