import { HX, HY, cradle, ellipse, onTable, piece, soften, tableQuad, toPath } from "./cradle-kit.mjs";

/** Faders: a mixer's five channels cut into one solid floor, each cap resting at its own level. */
const CHANNELS = [-0.6, -0.3, 0, 0.3, 0.6];
const LEVELS = [0.58, 0.36, 0.62, 0.26, 0.5];
const HALF_CAP = 0.098;

export default function faders() {
  const floor = ellipse(HX, HY, 300, 186);
  const slot = (u) => soften(tableQuad(u - 0.026, u + 0.026, Math.abs(u) > 0.5 ? 0.17 : 0.09, Math.abs(u) > 0.5 ? 0.83 : 0.93), 8);
  const cap = (grow) => (u, i) =>
    toPath(soften(tableQuad(u - HALF_CAP - grow * 0.8, u + HALF_CAP + grow * 0.8, LEVELS[i] - 0.062 - grow, LEVELS[i] + 0.062 + grow), 9 + grow * 90));
  return [
    ...cradle({
      cut: CHANNELS.map((u) => toPath(slot(u))).join(""),
      parts: CHANNELS.map(cap(0)),
      halos: CHANNELS.map(cap(0.042)),
      travel: CHANNELS.flatMap((u, i) => {
        const [a, b] = [onTable(u, LEVELS[i]), onTable(u, LEVELS[i] + 0.1)];
        return [b[0] - a[0], b[1] - a[1]].map((n) => Math.round(n * 10) / 10);
      }),
    }),
    ...Array.from({ length: 6 }, () => piece(floor, { role: "floor" })),
  ];
}
