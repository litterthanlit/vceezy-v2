import { flattenPath } from "../morph-kit.mjs";
import { CORE7 } from "./core7-traced.mjs";

/**
 * Play (high-craft): exact traced monolithic wave-cut play capsule from the
 * approved brainstorm sheet, preserving every soft pill corner radius and
 * sweeping crescent negative-space cut.
 *   L0, L1, L2 → Chunk 0 (rounded-D left capsule)
 *   L3, R3     → Chunk 1 (sweeping curved middle slice)
 *   R0, R1, R2 → Chunk 2 (rounded right arrowhead tip)
 */

export default function play() {
  const p = CORE7.play;
  const c0 = { outline: flattenPath(p.left), origin: [462, 289], meta: { chunk: 0 } };
  const c1 = { outline: flattenPath(p.mid), origin: [643, 289], meta: { chunk: 1 } };
  const c2 = { outline: flattenPath(p.right), origin: [845, 289], meta: { chunk: 2 } };

  return [
    { ...c0 },
    { ...c2 },
    { ...c0 },
    { ...c2 },
    { ...c0 },
    { ...c2 },
    { ...c1 },
    { ...c1 },
  ];
}
