import { CX, flattenPath } from "../morph-kit.mjs";
import { CORE7 } from "./core7-traced.mjs";

/**
 * Knob (high-craft): exact traced 3D beveled synthesizer rotary dial from the
 * approved brainstorm sheet.
 *   L0/R0 — exact outer VCEEZY cradle crescents
 *   L1/R1 — exact front-diagonal beveled skirt ribs
 *   L2/R2 — exact front-center beveled skirt ribs
 *   L3/R3 — exact elevated circular top cap (carved with a live sweeping
 *           V-wedge pointer notch in the runtime's transparent mask)
 * The remaining 6 upper/side beveled ribs render crisply on the detail layer.
 */

export default function knob() {
  const k = CORE7.knob;
  const { cx, cy } = k.capBox;
  return [
    { outline: flattenPath(k.cradleL), origin: [CX, 293], meta: { role: "cradle", side: -1 } },
    { outline: flattenPath(k.cradleR), origin: [CX, 293], meta: { role: "cradle", side: 1 } },
    { outline: flattenPath(k.ribsL[3]), origin: [CX, 370], meta: { role: "rib", side: -1 } },
    { outline: flattenPath(k.ribsR[3]), origin: [CX, 370], meta: { role: "rib", side: 1 } },
    { outline: flattenPath(k.ribsL[4]), origin: [CX, 406], meta: { role: "rib", side: -1 } },
    { outline: flattenPath(k.ribsR[4]), origin: [CX, 406], meta: { role: "rib", side: 1 } },
    { outline: flattenPath(k.capL), origin: [cx, cy], meta: { role: "cap", side: -1 } },
    { outline: flattenPath(k.capR), origin: [cx, cy], meta: { role: "cap", side: 1 } },
  ];
}
