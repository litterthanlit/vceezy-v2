import { CX, CY, brush, swell, arc, mirrorX } from "../morph-kit.mjs";

/** Bass: the flattened arcs round up into a woofer cone that thumps. */
export default function bass() {
  const rings = [
    { r: 186, w: 44 },
    { r: 136, w: 38 },
    { r: 88, w: 34 },
    { r: 42, w: 32 },
  ];
  const pieces = new Array(8);
  rings.forEach(({ r, w }, ring) => {
    const right = brush(arc([CX, CY], r, -84, 84), swell(w, 0, 0.6));
    pieces[ring * 2] = { outline: mirrorX(right, CX), origin: [CX, CY] };
    pieces[ring * 2 + 1] = { outline: right, origin: [CX, CY] };
  });
  return pieces;
}
