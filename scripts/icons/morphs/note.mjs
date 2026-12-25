import { cradle, ellipse, piece, soften, toPath } from "./cradle-kit.mjs";

/** Note: two quavers under one arched beam, the arch running parallel to the cradle. */
const LEFT = 594;
const RIGHT = 806;
const STEM = 20;

/** Height of the beam's top edge, a shallow arch leaning up to the right. */
const arch = (x) => 102 + 190 * (1 - Math.sqrt(1 - ((x - 730) / 400) ** 2)) - 0.05 * (x - 713);
const strip = (from, to, top, bottom) => {
  const xs = Array.from({ length: 33 }, (_, i) => from + ((to - from) * i) / 32);
  return [...xs.map((x) => [x, arch(x) + top]), ...xs.reverse().map((x) => [x, arch(x) + bottom])];
};

export default function note() {
  const beam = soften(strip(LEFT - STEM, RIGHT + STEM, 0, 98), 12);
  const gap = soften(strip(LEFT + STEM + 2, RIGHT - STEM - 2, 44, 60), 7);
  const stem = (x, bottom) => soften([[x - STEM, arch(x) + 20], [x + STEM, arch(x) + 20], [x + STEM, bottom], [x - STEM, bottom]], 6);
  const head = (x, y) => ellipse(x, y, 74, 51, -0.36);
  return [
    ...cradle({ cut: toPath(gap) }),
    piece(stem(LEFT, 412), { role: "stem", side: -1 }),
    piece(stem(RIGHT, 394), { role: "stem", side: 1 }),
    piece(head(545, 414), { role: "head", side: -1 }),
    piece(head(757, 396), { role: "head", side: 1 }),
    piece(beam, { role: "beam", side: -1 }),
    piece(beam, { role: "beam", side: 1 }),
  ];
}
