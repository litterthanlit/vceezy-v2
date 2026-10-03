/**
 * VCEEZY icon definitions — 24×24 grid, 2px live-area padding.
 * Each icon returns an array of path `d` strings (one per primitive).
 *
 * Weight scale: apex strokes 2.0–2.4, tips 0.8. Solid glyphs are reserved for
 * transport controls (play/pause/skip) so they read instantly at 14px.
 */
import {
  lune,
  lunePair,
  wedge,
  lens,
  circle,
  ring,
  roundedPolygon,
  rrect,
  rrectRing,
  comet,
  arrowhead,
  rot,
} from "./geometry.mjs";

const W = 2.2; // apex weight for straight strokes
const TIP = 0.8; // tip weight

// ---- shared parts ---------------------------------------------------------

const speaker = () =>
  roundedPolygon(
    [
      [2.5, 9],
      [6, 9],
      [10.5, 5],
      [10.5, 19],
      [6, 15],
      [2.5, 15],
    ],
    1
  );

/** Chevron pointing right with its vertex at (vx, 12), rotated by deg. */
const chevron = (deg, vx = 15.5, arm = 6) => {
  const v = rot([vx, 12], deg);
  const a = rot([vx - arm, 12 - arm], deg);
  const b = rot([vx - arm, 12 + arm], deg);
  return [wedge(v, 2.4, a, TIP), wedge(v, 2.4, b, TIP)];
};

/** Arrow pointing right, rotated by deg. Shaft gathers weight toward the head. */
const arrow = (deg, len = 1) => {
  const tip = [19.5, 12];
  const p = (q) => rot(q, deg);
  return [
    wedge(p([4.5 + (1 - len) * 3, 12]), TIP, p([18.6, 12]), W),
    wedge(p(tip), 2.4, p([13.5, 6]), TIP),
    wedge(p(tip), 2.4, p([13.5, 18]), TIP),
  ];
};

const check = (scale = 1, c = [12, 12]) => {
  const s = (q) => [c[0] + (q[0] - 12) * scale, c[1] + (q[1] - 12) * scale];
  const v = s([9.6, 17]);
  return [wedge(v, 2.4 * Math.max(scale, 0.85), s([4.5, 12]), TIP), wedge(v, 2.4 * Math.max(scale, 0.85), s([19.5, 6.5]), TIP)];
};

// ---- icons ----------------------------------------------------------------

export const icons = {
  // Brand -------------------------------------------------------------------

  /** The logo, distilled to three pairs for small sizes. */
  vceezy: () => [
    ...lunePair({ r: 11, s: 6.4, t: 2.1, phi: 66 }),
    ...lunePair({ r: 7.6, s: 4.9, t: 1.9, phi: 72 }),
    ...lunePair({ r: 4.3, s: 3.3, t: 1.6, phi: 80 }),
  ],

  /** Broadcast / live — a source with waves leaving it. */
  signal: () => [
    circle([12, 12], 1.9),
    ...lunePair({ r: 6.4, s: 5.6, t: 1.8, phi: 62 }),
    ...lunePair({ r: 10.6, s: 8.4, t: 2.1, phi: 58 }),
  ],

  // Transport ---------------------------------------------------------------

  play: () => [
    roundedPolygon(
      [
        [7.5, 4.2],
        [20, 12],
        [7.5, 19.8],
      ],
      2
    ),
  ],

  pause: () => [rrect(6, 4.5, 4, 15, 1.6), rrect(14, 4.5, 4, 15, 1.6)],

  next: () => [
    roundedPolygon(
      [
        [4.5, 5.2],
        [15.5, 12],
        [4.5, 18.8],
      ],
      1.6
    ),
    rrect(16.6, 5.2, 2.6, 13.6, 1.3),
  ],

  previous: () => [
    roundedPolygon(
      [
        [19.5, 5.2],
        [19.5, 18.8],
        [8.5, 12],
      ],
      1.6
    ),
    rrect(4.8, 5.2, 2.6, 13.6, 1.3),
  ],

  /** Circular arrows drawn as two comets chasing each other. */
  repeat: () => [
    comet([12, 12], 7.6, 196, 318, TIP, 2.3),
    arrowhead(...repeatHead(318)),
    comet([12, 12], 7.6, 16, 138, TIP, 2.3),
    arrowhead(...repeatHead(138)),
  ],

  // Sound -------------------------------------------------------------------

  volume: () => [
    speaker(),
    lune({ c: [10.5, 12], r: 4.9, s: 4.2, t: 1.7, phi: 58 }),
    lune({ c: [10.5, 12], r: 9.4, s: 7.6, t: 2, phi: 56 }),
  ],

  "volume-low": () => [speaker(), lune({ c: [10.5, 12], r: 4.9, s: 4.2, t: 1.7, phi: 58 })],

  "volume-mute": () => [
    speaker(),
    ...lens([14.5, 9], [20.5, 15], 2.1, TIP),
    ...lens([20.5, 9], [14.5, 15], 2.1, TIP),
  ],

  /** Headband is the logo arc turned upward. */
  headphones: () => [
    lune({ c: [12, 14.6], r: 10.6, s: 9.2, t: 2.1, phi: 84, angle: -90 }),
    rrect(2.5, 12.6, 4.6, 8, 2.1),
    rrect(16.9, 12.6, 4.6, 8, 2.1),
  ],

  /** Microphone resting in a crescent cradle. */
  mic: () => [
    rrect(8.6, 2.6, 6.8, 11.4, 3.4),
    lune({ c: [12, 9.8], r: 7.6, s: 7, t: 1.9, phi: 84, angle: 90 }),
    wedge([12, 17], 2, [12, 20.6], 1.6),
    ...lens([7.5, 21.2], [16.5, 21.2], 2, TIP),
  ],

  /** Vinyl with a crescent sheen. */
  disc: () => [
    ring([12, 12], 9.8, 8.1, [0.45, -0.45]),
    lune({ c: [12, 12], r: 5.6, s: 5.6, t: 1.3, phi: 52, angle: -45 }),
    circle([12, 12], 1.7),
  ],

  /** Audio waveform — bars swell in the middle like the logo strokes. */
  waveform: () => [
    ...lens([3.5, 9.5], [3.5, 14.5], W, TIP),
    ...lens([7.75, 6.5], [7.75, 17.5], W, TIP),
    ...lens([12, 3], [12, 21], W, TIP),
    ...lens([16.25, 7.5], [16.25, 16.5], W, TIP),
    ...lens([20.5, 10], [20.5, 14], W, TIP),
  ],

  cassette: () => [
    rrectRing(2, 5, 20, 14, 2.4, 1.7, [0.3, -0.3]),
    ring([8, 10.8], 2.5, 1.2),
    ring([16, 10.8], 2.5, 1.2),
    ...lens([7, 16], [17, 16], 1.8, TIP),
  ],

  // Site sections -----------------------------------------------------------

  /** Collection / grid view. */
  grid: () => [
    rrectRing(3, 3, 7.6, 7.6, 2.2, 1.8, [0.25, -0.25]),
    rrectRing(13.4, 3, 7.6, 7.6, 2.2, 1.8, [0.25, -0.25]),
    rrectRing(3, 13.4, 7.6, 7.6, 2.2, 1.8, [0.25, -0.25]),
    rrectRing(13.4, 13.4, 7.6, 7.6, 2.2, 1.8, [0.25, -0.25]),
  ],

  list: () => [
    circle([4.5, 6], 1.5),
    circle([4.5, 12], 1.5),
    circle([4.5, 18], 1.5),
    ...lens([8.5, 6], [21, 6], W, TIP),
    ...lens([8.5, 12], [21, 12], W, TIP),
    ...lens([8.5, 18], [17, 18], W, TIP),
  ],

  archive: () => [
    rrect(2.5, 3.5, 19, 5, 1.6),
    rrectRing(4, 9.5, 16, 11, 2.2, 1.7, [0.3, -0.3]),
    ...lens([9, 13.2], [15, 13.2], 2, TIP),
  ],

  /** Merch — the bag handle is the logo arc. */
  bag: () => [
    rrectRing(3.5, 8, 17, 13.5, 2.6, 1.8, [0.3, -0.3]),
    lune({ c: [12, 10.6], r: 7.4, s: 6.2, t: 1.9, phi: 80, angle: -90 }),
  ],

  wallet: () => [
    rrectRing(2.5, 5, 19, 14.5, 2.8, 1.8, [0.3, -0.3]),
    rrect(13.5, 10, 8, 4.8, 2.4) + circle([16.3, 12.4], 1.05, true),
  ],

  /** Owner / profile — shoulders are a crescent. */
  user: () => [
    circle([12, 7.6], 3.9),
    lune({ c: [12, 22.2], r: 9, s: 8.4, t: 2.4, phi: 82, angle: -90 }),
  ],

  /** NFT / token — eccentric hexagon with a source dot. */
  token: () => {
    const hex = (R, c = [12, 12]) =>
      Array.from({ length: 6 }, (_, i) => {
        const a = ((i * 60 - 90) * Math.PI) / 180;
        return [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)];
      });
    return [
      roundedPolygon(hex(10.2), 2.2) + roundedPolygon(hex(7.9, [12.3, 11.7]), 1.6, true),
      circle([12, 12], 1.25),
      ...lunePair({ r: 4.4, s: 3.4, t: 1.3, phi: 62 }),
    ];
  },

  "check-circle": () => [ring([12, 12], 10, 8.2, [0.45, -0.45]), ...check(0.62, [12, 12.2])],

  // Interface ---------------------------------------------------------------

  search: () => [
    ring([10.5, 10.5], 7.6, 5.6, [-0.45, -0.45]),
    wedge([16.2, 16.2], 2.8, [20.8, 20.8], 2.2),
  ],

  close: () => [...lens([5.5, 5.5], [18.5, 18.5], 2.4, 1.3), ...lens([18.5, 5.5], [5.5, 18.5], 2.4, 1.3)],

  plus: () => [...lens([12, 4.5], [12, 19.5], 2.4, 1.3), ...lens([4.5, 12], [19.5, 12], 2.4, 1.3)],

  /** Menu lines step in like decaying waves. */
  menu: () => [
    ...lens([3.5, 6.5], [20.5, 6.5], W, TIP),
    ...lens([3.5, 12], [20.5, 12], W, TIP),
    ...lens([3.5, 17.5], [14, 17.5], W, TIP),
  ],

  check: () => check(),

  "arrow-right": () => arrow(0),
  "arrow-left": () => arrow(180),
  "arrow-up-right": () => arrow(-45, 0.85),

  "chevron-right": () => chevron(0),
  "chevron-left": () => chevron(180),
  "chevron-down": () => chevron(90),
  "chevron-up": () => chevron(-90),

  // Theme -------------------------------------------------------------------

  sun: () => [
    circle([12, 12], 4),
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (i * 45 * Math.PI) / 180;
      const p = (rr) => [12 + rr * Math.cos(a), 12 + rr * Math.sin(a)];
      return wedge(p(6.6), 2, p(9.9), TIP);
    }),
  ],

  /** The moon is the logo crescent, half-swept. */
  moon: () => [lune({ c: [12, 12], r: 9.2, s: 9.2, t: 4.6, phi: 88, angle: 135 })],
};

/** Arrowhead args for a repeat comet ending at angle `a` on R=7.6. */
function repeatHead(a) {
  const R = 7.6;
  // the tip leads the stroke along the arc; it points along the direction of
  // travel, tilted slightly inward so the head hugs the circle
  const lead = ((a + 16) * Math.PI) / 180;
  const tip = [12 + R * Math.cos(lead), 12 + R * Math.sin(lead)];
  return [tip, a + 16 + 90 - 8, 4.6, 5.6, 0.7];
}
