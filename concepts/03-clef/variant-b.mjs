// Variant B — "resonant clef": the ball head is the source, the curl is the
// logo's nested crescents ))) wrapping round it, the outermost one carrying
// the clef's long tail. Two dots.
import { spline, knots, segments, disc, brushDot, displace, brush, swell, arc, T } from "./lib.mjs";

const S = 112;
const H = [500, 196];
const at = (x, y) => [H[0] + x * S, H[1] + y * S];

function build({ squash = 1, wobble = 0, dotKick = 0, head = 1, ring = 0, tilt = 0, lift = 0 } = {}) {
  // outer curl (with tail)
  const ctrl = [
    [0.05, 0.0],
    [0.15, -0.6],
    [0.7, -1.12],
    [1.45, -1.15],
    [2.15, -0.72],
    [2.45, 0.0],
    [2.25, 0.85],
    [1.6, 1.7],
    [0.75, 2.35],
    [-0.2, 2.75],
  ].map(([x, y]) => at(x, y));
  let centre = spline(ctrl, 30);
  if (wobble) centre = displace(centre, (s) => wobble * S * Math.max(0, s - 0.3) ** 1.6 * 2.2);
  const W = knots([
    [0, 0.26 * S],
    [0.08, 0.2 * S],
    [0.28, 0.3 * S],
    [0.44, 0.42 * S],
    [0.62, 0.34 * S],
    [0.82, 0.16 * S],
    [1, 0],
  ]);
  const [cA, cB] = segments(centre, W, [
    [0, 0.5],
    [0.5, 1],
  ]);
  // inner echo crescents, concentric round a point right of the head
  const E = at(0.95 + ring * 0.1, -0.08);
  const e1 = brush(arc(E, 0.95 * S * (1 + ring * 0.25), -62, 62), swell(0.3 * S, 0, 0.6));
  const e2 = brush(arc(E, 0.55 * S * (1 + ring * 0.35), -58, 58), swell(0.24 * S, 0, 0.6));
  const e3 = brush(arc(E, 0.2 * S * (1 + ring * 0.5), -55, 55), swell(0.16 * S, 0, 0.6));
  const headO = disc(H, 0.5 * S * head);
  const dTop = disc(at(3.05, -0.5 - dotKick * 0.6), 0.2 * S);
  const dBot = disc(at(3.05, 0.5 + dotKick * 0.6), 0.2 * S);
  const o = H;
  const raw = [
    { outline: cB, origin: o }, // L0 → tail
    { outline: cA, origin: o }, // R0 → arch + shoulder
    { outline: headO, origin: H }, // L1 → head
    { outline: e1, origin: E }, // R1 → outer echo
    { outline: dTop, origin: o }, // L2 → upper dot  (crosses; revisit)
    { outline: e2, origin: E }, // R2 → mid echo
    { outline: dBot, origin: o }, // L3 → lower dot
    { outline: e3, origin: E }, // R3 → inner echo
  ];
  const pivot = [667, 300];
  return raw.map((p) => ({ ...p, outline: T(p.outline, { origin: pivot, scaleY: squash, scaleX: 1 / Math.sqrt(squash), rotate: tilt, dy: lift }) }));
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "anticipate", pieces: build({ squash: 0.88, ring: -0.3, dotKick: -0.2, head: 0.88 }) },
    { label: "kick", pieces: build({ squash: 1.08, ring: 0.8, dotKick: 0.5, head: 1.2, wobble: 0.5, lift: -12 }) },
    { label: "rebound", pieces: build({ squash: 0.97, ring: 0.2, wobble: -0.3, head: 0.95 }) },
  ],
};
