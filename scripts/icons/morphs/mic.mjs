import { HX, cradle, crescent, ellipse, piece, soften, toPath } from "./cradle-kit.mjs";

/** Mic: a studio condenser hanging in the crescents, which are its shock mount. */
export default function mic() {
  const half = 92;
  const body = soften(
    [...ellipse(HX, 132, half, 88, 0, Math.PI, 2 * Math.PI), [HX + half, 424], [HX + half * 0.76, 506], [HX - half * 0.76, 506], [HX - half, 424]],
    26
  );
  const slat = (y, inset) => crescent(HX, y, half - inset, 26, 0.12, Math.PI - 0.12, 17);
  const band = [...ellipse(HX, 286, half + 6, 30, 0, 0, Math.PI), ...ellipse(HX, 272, half + 6, 30, 0, 0, Math.PI).reverse()];
  const badge = ellipse(HX, 388, 17, 21);
  const ring = (side) => crescent(HX, 290, 212, 150, side < 0 ? Math.PI - 0.95 : -0.95, side < 0 ? Math.PI + 0.95 : 0.95, 52);
  return [
    ...cradle({ cut: [slat(88, 30), slat(132, 17), slat(176, 15), slat(220, 15), band, badge].map(toPath).join("") }),
    piece(ring(-1), { role: "ring" }),
    piece(ring(1), { role: "ring" }),
    ...Array.from({ length: 4 }, () => piece(body, { role: "body" })),
  ];
}
