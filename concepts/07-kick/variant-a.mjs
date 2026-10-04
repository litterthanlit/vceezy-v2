// Variant A — front-on kick: heavy brush hoop on two splayed spurs, the band
// logo (( )) printed on the resonant head.
import { CX, brush, arc, swell, plateau, lopsided, logoOutlines, transform, movePieces } from "./lib.mjs";

const D = [CX, 250];
const R = 200;

function build({ bulge = 1, dy = 0, logoScale = 0.44 } = {}) {
  const half = (side) => brush(arc(D, R, side - 90 - 22, side + 90 + 22, 180), plateau(50, 0.06));
  const spur = (dir) => {
    const a = (dir < 0 ? 138 : 42) * (Math.PI / 180);
    const p0 = [D[0] + (R - 20) * Math.cos(a), D[1] + (R - 20) * Math.sin(a)];
    const p1 = [D[0] + dir * 330, 566];
    return brush([p0, p1].length === 2 ? Array.from({ length: 81 }, (_, i) => [p0[0] + ((p1[0] - p0[0]) * i) / 80, p0[1] + ((p1[1] - p0[1]) * i) / 80]) : [], lopsided(40, 0.18, 0.6, 0.9));
  };
  const logo = logoOutlines();
  const mini = (i) => transform(logo[i], { origin: [CX, 281.5], scale: logoScale * bulge, dx: D[0] - CX, dy: D[1] - 281.5 });
  const pieces = [
    { outline: half(180), origin: D },
    { outline: half(0), origin: D },
    { outline: spur(-1), origin: D },
    { outline: spur(1), origin: D },
    { outline: mini(4), origin: D },
    { outline: mini(5), origin: D },
    { outline: mini(6), origin: D },
    { outline: mini(7), origin: D },
  ];
  return dy ? movePieces(pieces, { dy }) : pieces;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "kick", pieces: build({ bulge: 1.25, dy: -30 }) },
    { label: "rebound", pieces: build({ bulge: 0.9, dy: 6 }) },
  ],
};
