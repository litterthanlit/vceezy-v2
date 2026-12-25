import { cradle, onFloor, piece, soften, tableQuad, toPath } from "./cradle-kit.mjs";

/** Keys: seven piano keys, A to G, so the black keys fall evenly either side of the middle D. */
const WIDTH = 2 / 7;
const GAP = 0.018;
const BLACK = [1, 3, 4, 6];
const edge = (i) => -1 + WIDTH * i;

const white = (i) => soften(onFloor(tableQuad(edge(i) + GAP, edge(i + 1) - GAP, 0, 1)), 12);
const black = (i, grow) => soften(onFloor(tableQuad(edge(i) - 0.058 - grow, edge(i) + 0.058 + grow, -0.1, 0.56 + grow * 0.9), grow ? -6 : 0), grow ? 14 : 9);

export default function keys() {
  return [
    ...cradle({ cut: BLACK.map((i) => toPath(black(i, 0.042))).join(""), parts: [toPath(white(3)), ...BLACK.map((i) => toPath(black(i, 0)))] }),
    ...[0, 6, 1, 5, 2, 4].map((i) => piece(white(i), { key: i })),
  ];
}
