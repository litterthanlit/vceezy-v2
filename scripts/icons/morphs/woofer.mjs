import { CX, flattenPath } from "../morph-kit.mjs";
import { CORE7 } from "./core7-traced.mjs";

/**
 * Woofer (high-craft): exact traced sculptural subwoofer cone from the
 * approved brainstorm sheet.
 *   L0/R0 — exact outer VCEEZY cradle crescents
 *   L1/R1 — exact gravity-weighted outer cone surround ring
 *   L2/R2 — exact stepped mid-cone crescent ring
 *   L3/R3 — exact sculpted dust-cap dome (carved with exact gloss crescent
 *           in the runtime, plus the exact inner funnel step on detail)
 */

export default function woofer() {
  const w = CORE7.woofer;
  return [
    { outline: flattenPath(w.cradleL), origin: [CX, 288], meta: { ring: 0, side: -1 } },
    { outline: flattenPath(w.cradleR), origin: [CX, 288], meta: { ring: 0, side: 1 } },
    { outline: flattenPath(w.surroundL), origin: [CX, 288], meta: { ring: 1, side: -1 } },
    { outline: flattenPath(w.surroundR), origin: [CX, 288], meta: { ring: 1, side: 1 } },
    { outline: flattenPath(w.midL), origin: [CX, 276], meta: { ring: 2, side: -1 } },
    { outline: flattenPath(w.midR), origin: [CX, 276], meta: { ring: 2, side: 1 } },
    { outline: flattenPath(w.domeL), origin: [CX, 345], meta: { ring: 3, side: -1 } },
    { outline: flattenPath(w.domeR), origin: [CX, 345], meta: { ring: 3, side: 1 } },
  ];
}
