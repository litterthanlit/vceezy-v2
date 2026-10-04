// Variant A — one calligraphic stroke: ball head, a single swelled curl cut
// into five seamless segments, two pressed-brush dots.
import { spline, knots, segments, disc, brushDot, displace, T } from "./lib.mjs";

const S = 118; // staff space
const H = [517, 178]; // head centre (on the F line)
const at = (x, y) => [H[0] + x * S, H[1] + y * S];

function build({ squash = 1, wobble = 0, dotKick = 0, head = 1, lift = 0, tilt = 0 } = {}) {
  const ctrl = [
    [0.05, 0.0],
    [0.2, -0.55],
    [0.65, -1.02],
    [1.3, -1.08],
    [1.95, -0.7],
    [2.2, -0.05],
    [2.0, 0.75],
    [1.45, 1.6],
    [0.7, 2.35],
    [-0.15, 2.85],
  ].map(([x, y]) => at(x, y));
  let centre = spline(ctrl, 30);
  // plucked: the head end is anchored, the tail whips
  if (wobble) centre = displace(centre, (s) => wobble * S * Math.max(0, s - 0.3) ** 1.6 * 2.2);
  const W = knots([
    [0, 0.3 * S],
    [0.06, 0.24 * S],
    [0.14, 0.22 * S],
    [0.3, 0.36 * S],
    [0.45, 0.5 * S],
    [0.62, 0.4 * S],
    [0.8, 0.2 * S],
    [1, 0],
  ]);
  const [c1, c2, c3, c4, c5] = segments(centre, W, [
    [0, 0.18],
    [0.18, 0.36],
    [0.36, 0.56],
    [0.56, 0.76],
    [0.76, 1],
  ]);
  const headO = disc(H, 0.52 * S * head);
  const dTop = brushDot(at(2.85, -0.5 - dotKick * 0.6), 0.36 * S, 0.5 * S, 115);
  const dBot = brushDot(at(2.85 + dotKick * 0.2, 0.5 + dotKick * 0.6), 0.36 * S, 0.5 * S, 115);
  const o = H;
  const raw = [
    { outline: c5, origin: o }, // L0 → tail
    { outline: c3, origin: o }, // R0 → shoulder
    { outline: c1, origin: o }, // L1 → rise
    { outline: c4, origin: o }, // R1 → descent
    { outline: headO, origin: H }, // L2 → head
    { outline: dTop, origin: o }, // R2 → upper dot
    { outline: c2, origin: o }, // L3 → top arch
    { outline: dBot, origin: o }, // R3 → lower dot
  ];
  const pivot = [667, 300];
  return raw.map((p) => ({ ...p, outline: T(p.outline, { origin: pivot, scaleY: squash, scaleX: 1 / Math.sqrt(squash), rotate: tilt, dy: lift }) }));
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "anticipate", pieces: build({ squash: 0.86, wobble: -0.25, dotKick: -0.15, head: 0.9, tilt: -4 }) },
    { label: "kick", pieces: build({ squash: 1.1, wobble: 0.6, dotKick: 0.6, head: 1.18, lift: -16, tilt: 5 }) },
    { label: "rebound", pieces: build({ squash: 0.96, wobble: -0.35, dotKick: 0.15, head: 0.96, tilt: -2 }) },
  ],
};
