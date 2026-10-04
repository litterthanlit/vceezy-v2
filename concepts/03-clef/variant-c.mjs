// Variant C — "clef on the F line": a bold brush clef sitting on one long
// tapered staff line that runs through the head and between the dots — the
// thing that makes it an F clef. The logo's two long outer arcs straighten
// into the line; the inner arcs curl into the clef.
import { spline, knots, segments, disc, brushDot, displace, brush, line, T } from "./lib.mjs";

const S = 118;
const H = [560, 196];
const at = (x, y) => [H[0] + x * S, H[1] + y * S];

function build({ squash = 1, wobble = 0, dotKick = 0, head = 1, string = 0, tilt = 0, lift = 0 } = {}) {
  const ctrl = [
    [0.05, 0.0],
    [0.2, -0.55],
    [0.65, -1.02],
    [1.3, -1.08],
    [1.95, -0.7],
    [2.2, -0.05],
    [2.0, 0.75],
    [1.45, 1.6],
    [0.7, 2.3],
    [-0.15, 2.75],
  ].map(([x, y]) => at(x, y));
  let centre = spline(ctrl, 30);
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
  const [c1, c2, c3] = segments(centre, W, [
    [0, 0.3],
    [0.3, 0.62],
    [0.62, 1],
  ]);
  // staff line: two halves meeting under the head/curl, plucked into a bow on kicks
  const y = H[1];
  const bow = (x) => string * 60 * Math.sin((Math.PI * (x - 60)) / (1280 - 60));
  const half = (x0, x1, flip) => {
    const pts = line([x0, y], [x1, y], 200).map(([x, yy]) => [x, yy + bow(x)]);
    return brush(pts, (s) => {
      const u = flip ? 1 - s : s; // u = 0 at the outer tip
      return 34 * Math.sin((Math.PI / 2) * Math.min(1, u / 0.9)) ** 0.8;
    });
  };
  const lineL = half(60, 720, false);
  const lineR = half(1280, 600, false);
  const headO = disc(H, 0.52 * S * head);
  const dTop = disc(at(2.85, -0.5 - dotKick * 0.6), 0.19 * S);
  const dBot = disc(at(2.85, 0.5 + dotKick * 0.6), 0.19 * S);
  const o = H;
  const raw = [
    { outline: lineL, origin: o }, // L0 → staff line, left half
    { outline: lineR, origin: o }, // R0 → staff line, right half
    { outline: c3, origin: o }, // L1 → tail
    { outline: c2, origin: o }, // R1 → shoulder
    { outline: headO, origin: H }, // L2 → head
    { outline: dTop, origin: o }, // R2 → upper dot
    { outline: c1, origin: o }, // L3 → rise
    { outline: dBot, origin: o }, // R3 → lower dot
  ];
  const pivot = [667, 300];
  return raw.map((p) => ({ ...p, outline: T(p.outline, { origin: pivot, scaleY: squash, scaleX: 1 / Math.sqrt(squash), rotate: tilt, dy: lift }) }));
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "anticipate", pieces: build({ squash: 0.88, string: -0.5, dotKick: -0.15, head: 0.9 }) },
    { label: "kick", pieces: build({ squash: 1.08, string: 1, wobble: 0.5, dotKick: 0.5, head: 1.18, lift: -10 }) },
    { label: "rebound", pieces: build({ squash: 0.97, string: -0.6, wobble: -0.3, head: 0.96 }) },
  ],
};
