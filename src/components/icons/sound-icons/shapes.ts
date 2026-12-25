import { BODY_POINTS, centre, crescent, cut, flow, hub, round, type Outline, type Point } from "./geometry";

interface SoundIconShape {
  /** The solid silhouette. */
  body: Outline;
  /** The hole the eye goes to first. */
  main: Outline;
  /** A solid disc inside `main`, which turns it into a ring. */
  disc?: Outline;
  second?: Outline;
  /** Up to five more. */
  holes?: readonly Outline[];
}

/**
 * Hand-placed drawings: one heavy shape, holes cut out of it, nothing quite
 * straight. In morph order, so each silhouette is close to the next.
 */
const SHAPES = {
  tape: {
    body: cut(
      [
        [-116, -72, 20, 2],
        [113, -77, 18, -1],
        [117, 72, 19, -2],
        [53, 75, 3, 0],
        [41, 51, 3, 1],
        [-40, 50, 3, 0],
        [-51, 77, 3, 1],
        [-113, 76, 20, 2],
      ],
      BODY_POINTS,
    ),
    main: hub(-51, -13, 27, 0.12),
    second: hub(51, -15, 24, 0.4),
    holes: [
      cut([
        [-13, -27, 6],
        [14, -28, 6],
        [15, 2, 6],
        [-12, 3, 6],
      ]),
    ],
  },
  speaker: {
    body: cut(
      [
        [-66, -107, 19, 2],
        [60, -111, 21, -2],
        [67, 104, 23, 2],
        [-71, 107, 18, -2],
      ],
      BODY_POINTS,
    ),
    main: round(-1, 34, 50),
    disc: round(-1, 34, 39),
    second: round(-3, -66, 17),
    holes: [crescent(-1, 34, 25, 3.75, 0.95, 9)],
  },
  boombox: {
    body: cut(
      [
        [-120, -43, 21, 0],
        [-80, -46, 6, 1],
        [-68, -91, 21, 2],
        [63, -97, 23, 0],
        [77, -52, 7, 0],
        [118, -55, 20, -1],
        [121, 70, 25, 2],
        [-116, 76, 21, -2],
      ],
      BODY_POINTS,
    ),
    main: round(-59, 17, 42),
    disc: round(-59, 17, 32),
    second: crescent(-59, 17, 20, 3.75, 0.95, 8),
    holes: [
      cut([
        [-54, -50, 6],
        [-45, -73, 9, 1],
        [46, -77, 10],
        [55, -54, 6],
      ]),
      cut([
        [6, -26, 6],
        [97, -30, 7],
        [99, 1, 7],
        [8, 5, 6],
      ]),
      cut([
        [8, 23, 6],
        [99, 18, 6],
        [99, 30, 6],
        [8, 35, 6],
      ]),
      cut([
        [9, 46, 6],
        [70, 43, 6],
        [70, 55, 6],
        [9, 58, 6],
      ]),
    ],
  },
  pads: {
    body: cut(
      [
        [-114, -68, 22, 2],
        [111, -76, 24, -1],
        [117, 70, 22, 2],
        [-109, 78, 24, -1],
      ],
      BODY_POINTS,
    ),
    main: round(-84, -40, 11),
    second: round(-52, -41, 11),
    holes: [
      cut([
        [-94, -7, 8],
        [-56, -9, 8],
        [-54, 47, 9],
        [-91, 50, 10],
      ]),
      cut([
        [-44, -9, 8],
        [-5, -11, 8],
        [-3, 45, 10],
        [-42, 47, 9],
      ]),
      cut([
        [6, -11, 8],
        [45, -13, 8],
        [47, 42, 9],
        [8, 45, 10],
      ]),
      cut([
        [56, -14, 8],
        [93, -16, 9],
        [96, 39, 10],
        [58, 41, 9],
      ]),
      cut([
        [-24, -51, 7],
        [92, -56, 8],
        [93, -34, 8],
        [-23, -30, 7],
      ]),
    ],
  },
  turntable: {
    body: cut(
      [
        [-117, -73, 22, 2],
        [111, -80, 20, -1],
        [118, 72, 24, 2],
        [-111, 80, 22, -2],
      ],
      BODY_POINTS,
    ),
    main: round(-29, 1, 65),
    disc: round(-29, 1, 56),
    second: round(-29, 1, 7),
    holes: [
      flow([
        [75, -59],
        [88, -59],
        [90, -32],
        [90, -4],
        [77, 24],
        [60, 45],
        [50, 38],
        [64, 16],
        [76, -8],
        [76, -32],
      ]),
      round(93, 50, 9),
      crescent(-29, 1, 36, -0.8, 0.62, 9),
      crescent(-29, 1, 36, 2.34, 0.62, 9),
    ],
  },
  record: {
    body: round(0, 0, 103, BODY_POINTS),
    main: round(1, 0, 20),
    holes: [
      flow([
        [-30, -75],
        [-64, -48],
        [-80, -4],
        [-66, 46],
        [-34, 74],
        [-53, 42],
        [-60, -2],
        [-51, -44],
      ]),
      flow([
        [-24, -45],
        [-43, -26],
        [-50, 0],
        [-42, 27],
        [-24, 45],
        [-32, 24],
        [-35, 0],
        [-32, -24],
      ]),
      flow([
        [32, -75],
        [66, -46],
        [80, -2],
        [66, 46],
        [36, 73],
        [53, 42],
        [60, 0],
        [51, -44],
      ]),
      flow([
        [26, -45],
        [44, -26],
        [50, 0],
        [43, 27],
        [25, 45],
        [33, 24],
        [36, 0],
        [33, -24],
      ]),
    ],
  },
  headphones: {
    body: flow(
      [
        [-62, -88],
        [0, -106],
        [62, -90],
        [98, -46],
        [110, 2],
        [120, 34],
        [112, 76],
        [80, 94],
        [48, 76],
        [40, 34],
        [54, 4],
        [76, -8],
        [58, -50],
        [0, -76],
        [-56, -48],
        [-74, -8],
        [-54, 6],
        [-40, 38],
        [-48, 80],
        [-82, 98],
        [-113, 78],
        [-120, 36],
        [-110, 0],
        [-98, -46],
      ],
      BODY_POINTS,
    ),
    main: flow([
      [-86, 20],
      [-73, 28],
      [-66, 51],
      [-73, 72],
      [-86, 81],
      [-81, 66],
      [-79, 50],
      [-81, 34],
    ]),
    second: flow([
      [84, 17],
      [71, 25],
      [64, 48],
      [71, 69],
      [84, 77],
      [79, 62],
      [77, 47],
      [79, 31],
    ]),
  },
  note: {
    body: cut(
      [
        [-52, -82, 14, 2],
        [84, -105, 18, -1],
        [91, 46, 20, 1],
        [80, 87, 28, 1],
        [44, 96, 28, 1],
        [9, 74, 26, 1],
        [24, 41, 27, 1],
        [56, 36, 7, 0],
        [54, -43, 6, 1],
        [-18, -30, 6, 0],
        [-15, 64, 20, 1],
        [-27, 104, 30, 1],
        [-70, 115, 31, 1],
        [-101, 90, 27, 1],
        [-86, 56, 30, 1],
        [-53, 52, 7, 0],
      ],
      BODY_POINTS,
    ),
    main: flow([
      [-29, -61],
      [2, -68],
      [34, -74],
      [65, -81],
      [66, -69],
      [35, -61],
      [3, -55],
      [-28, -48],
    ]),
  },
  mic: {
    body: flow(
      [
        [-4, -94],
        [32, -112],
        [70, -100],
        [93, -66],
        [88, -26],
        [59, 2],
        [30, 15],
        [4, 46],
        [-32, 86],
        [-62, 112],
        [-86, 110],
        [-92, 88],
        [-68, 56],
        [-36, 14],
        [-20, -16],
        [-24, -58],
      ],
      BODY_POINTS,
    ),
    main: flow([
      [-36, 38],
      [-25, 34],
      [-23, 44],
      [-34, 58],
      [-45, 71],
      [-54, 71],
      [-54, 61],
      [-46, 50],
    ]),
    holes: [
      flow([
        [-4, -65],
        [16, -67],
        [40, -57],
        [56, -38],
        [61, -16],
        [49, -28],
        [34, -44],
        [14, -56],
      ]),
      flow([
        [14, -90],
        [38, -89],
        [62, -75],
        [76, -54],
        [79, -34],
        [66, -47],
        [51, -64],
        [32, -78],
      ]),
      flow([
        [-15, -36],
        [1, -32],
        [17, -19],
        [28, -4],
        [19, 3],
        [7, -9],
        [-6, -20],
        [-18, -26],
      ]),
    ],
  },
} satisfies Record<string, SoundIconShape>;

export type SoundIconName = keyof typeof SHAPES;
export const soundIconNames = Object.keys(SHAPES) as SoundIconName[];

export const nextSoundIcon = (name: SoundIconName): SoundIconName =>
  soundIconNames[(soundIconNames.indexOf(name) + 1) % soundIconNames.length];

export interface Piece {
  points: Outline;
  solid: boolean;
}

const EXTRA_HOLES = 5;

/**
 * Every icon as the same nine pieces, in paint order: body, main hole, disc,
 * second hole, five more. A piece an icon has no use for waits as a single
 * point inside another hole, so it can grow back out of it.
 */
export function soundIconPieces(name: SoundIconName): Piece[] {
  const shape: SoundIconShape = SHAPES[name];
  const waiting = (inside: Outline): Point[] => {
    const at = centre(inside);
    return inside.map(() => at);
  };
  const second = shape.second ?? waiting(shape.main);
  const hole = (points: Outline): Piece => ({ points, solid: false });
  return [
    { points: shape.body, solid: true },
    hole(shape.main),
    { points: shape.disc ?? waiting(shape.main), solid: true },
    hole(second),
    ...Array.from({ length: EXTRA_HOLES }, (_, i) => hole(shape.holes?.[i] ?? waiting(i % 2 ? shape.main : second))),
  ];
}

const inUse = ({ points: [first, ...rest] }: Piece) => rest.some(([x, y]) => x !== first[0] || y !== first[1]);

/** The whole icon as one even-odd path. */
export function soundIconPath(name: SoundIconName): string {
  return soundIconPieces(name)
    .filter(inUse)
    .map(({ points }) => {
      const mid = (i: number) => {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
      };
      return `M${mid(points.length - 1)}${points.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(i)}`).join("")}Z`;
    })
    .join("");
}
