import { CX, CY, arc, brush, roundedPath, logoOutlines, transform } from "../morph-kit.mjs";

/**
 * Headphones: the outer crescents arch into the headband, the next pair
 * round off into the ear cups, and the inner two pairs shrink to a small copy
 * of the logo between the cups: the music you hear in them.
 *
 *   L0 R0        the headband, one half each, meeting over the top.
 *   L1 R1        the ear cups.
 *   L2 R2 L3 R3  the logo's inner crescents at SMALL scale, between the cups.
 *
 * Each piece's `meta` carries its role and side; the headband halves also
 * the arch's centre (cx, cy) and radii (rx, ry), which they travel round; the
 * small crescents their ring (2 or 3) and the scale they were drawn at.
 */
export const LOOK = {
  rx: 300, // headband: horizontal radius
  ry: 248, // vertical radius
  bandY: CY + 56, // headband centre: its top sits at the logo's top edge
  band: 30, // headband weight at its thickest
  cupW: 92, // ear cup width
  cupTop: CY + 30,
  cupBottom: CY + 186,
  cupR: 40, // ear cup corner radius
  small: 0.42, // scale of the little logo between the cups
};

function headband(side) {
  const { rx, ry, bandY, band, cupTop } = LOOK;
  // From just past the top centre (so the halves overlap into one band) round to the side, stopping at the cup top.
  const centre = arc([0, 0], 1, side > 0 ? 268 : 272, side > 0 ? 360 : 180, 160)
    .map(([x, y]) => [CX + x * rx, bandY + y * ry])
    .filter(([, y]) => y <= cupTop + 6);
  // Thick over the top, tapering a little into the cups, never to a point at the top so the halves join.
  return brush(centre, (s) => band * (0.62 + 0.38 * Math.cos((Math.PI / 2) * s)));
}

function cup(side) {
  const { rx, cupW, cupTop, cupBottom, cupR } = LOOK;
  const x0 = CX + side * rx - cupW / 2;
  const x1 = x0 + cupW;
  const corners = [
    [x0 + cupW / 2, cupTop],
    [x1, cupTop],
    [x1, cupBottom],
    [x0, cupBottom],
    [x0, cupTop],
    [x0 + cupW / 2, cupTop],
  ];
  return roundedPath(corners, cupR).slice(0, -1);
}

export default function headphones() {
  const { small, rx, ry, bandY } = LOOK;
  const band = (side) => ({ outline: headband(side), origin: [CX, CY], meta: { role: "band", side, cx: CX, cy: bandY, rx, ry } });
  const logo = logoOutlines();
  const mini = (i) => ({
    outline: transform(logo[i], { scale: small, dy: 52 }),
    origin: [CX, CY],
    meta: { role: "note", side: i % 2 ? 1 : -1, ring: i >> 1, small },
  });
  return [
    band(-1),
    band(1),
    { outline: cup(-1), origin: [CX, CY], meta: { role: "cup", side: -1 } },
    { outline: cup(1), origin: [CX, CY], meta: { role: "cup", side: 1 } },
    mini(4),
    mini(5),
    mini(6),
    mini(7),
  ];
}
