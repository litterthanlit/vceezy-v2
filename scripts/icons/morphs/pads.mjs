import { cradle, onFloor, piece, soften, tableQuad, toPath } from "./cradle-kit.mjs";

/** Pads: a drum machine's 4 × 3 grid lying on the table, its outer corners just worn round by the cradle. */
const ROWS = [[0.06, 0.34], [0.4, 0.66], [0.715, 0.955]];
const COLUMNS = [[-0.88, -0.475], [-0.415, -0.032], [0.032, 0.415], [0.475, 0.88]];

const pad = (row, column) => soften(onFloor(tableQuad(...COLUMNS[column], ...ROWS[row]), -14), 20);

export default function pads() {
  const outer = ROWS.flatMap((_, row) => [pad(row, 0), pad(row, 3)]);
  return [
    ...cradle({ parts: outer.map(toPath) }),
    ...ROWS.flatMap((_, row) => [piece(pad(row, 1), { pad: row * 2 }), piece(pad(row, 2), { pad: row * 2 + 1 })]),
  ];
}
