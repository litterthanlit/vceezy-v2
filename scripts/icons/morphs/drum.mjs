import { HX, cradle, ellipse, piece, soften, toPath } from "./cradle-kit.mjs";

/** Drum: a roped drum seen from above, two sticks crossing over its skin. */
const SKIN = [HX, 200, 214, 100];
const SHELL_DROP = 178;

const stick = (tip, end, grow = 0) => {
  const [dx, dy] = [end[0] - tip[0], end[1] - tip[1]];
  const d = Math.hypot(dx, dy);
  const [nx, ny] = [-dy / d, dx / d];
  const at = (t, w) => [[tip[0] + dx * t + nx * w, tip[1] + dy * t + ny * w], [tip[0] + dx * t - nx * w, tip[1] + dy * t - ny * w]];
  const right = [at(-0.02 - grow / d, 6 + grow), at(0.05, 11 + grow), at(0.12, 7 + grow), at(1, 12 + grow)];
  return soften([...right.map((p) => p[0]), ...right.map((p) => p[1]).reverse()], 9);
};

export default function drum() {
  const [cx, cy, rx, ry] = SKIN;
  const skin = ellipse(cx, cy, rx, ry);
  const rim = 25;
  const top = ellipse(cx, cy + rim, rx, ry, 0, Math.PI, 0);
  const bottom = ellipse(cx, cy + SHELL_DROP, rx * 0.86, ry * 0.95, 0, 0, Math.PI);
  const shell = soften([...top, ...bottom], 10);
  // V ropes, following the shell's curve.
  const wall = (a, v) => {
    const k = 1 - 0.14 * v;
    return [cx + rx * k * Math.cos(a), cy + rim + (SHELL_DROP - rim) * v + ry * (1 - 0.05 * v) * Math.sin(a)];
  };
  const ropes = Array.from({ length: 5 }, (_, i) => {
    const a = Math.PI * (0.16 + (i * 0.68) / 4);
    const half = 0.078 * Math.PI;
    return soften([wall(a - half, 0.3), wall(a + half, 0.3), wall(a, 0.84)], 8);
  });
  const sticks = [[[632, 196], [500, 34]], [[712, 188], [846, 30]]];
  return [
    ...cradle({
      cut: ropes.map(toPath).join(""),
      parts: sticks.map(([a, b]) => toPath(stick(a, b))),
      halos: sticks.map(([a, b]) => toPath(stick(a, b, 11))),
      pivots: sticks.flatMap(([, butt]) => butt),
    }),
    piece(shell, { role: "shell" }),
    piece(shell, { role: "shell" }),
    piece(skin, { role: "skin" }),
    piece(skin, { role: "skin" }),
    piece(skin, { role: "skin" }),
    piece(skin, { role: "skin" }),
  ];
}
