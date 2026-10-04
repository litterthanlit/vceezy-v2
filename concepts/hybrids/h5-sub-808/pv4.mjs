import { build, LOOK } from "./concept.mjs";
import { chirp, bounds, buildWoofer, PLOOK, CX, CY } from "./core.mjs";
// static look test: re-run raw with a custom wave look
function make(label, wave, R = 205, lipGap = 22) {
  const wl = { ...PLOOK, R, alpha: 50, roll: 0 };
  const w = buildWoofer({}, [0, 0], wl);
  const lip = w.lipHeavy.filter(([, y]) => Math.abs(y) < 30);
  const xs = Math.max(...lip.map((p) => p[0])) + lipGap;
  const wv = chirp({ ...LOOK.wave, ...wave, xs, ay: 0 });
  const parts = [w.plate, w.fer, w.lipThin, w.lipHeavy, w.cap, ...wv.parts];
  const b = bounds(parts);
  const dx = CX - (b.x0 + b.x1) / 2, dy = CY - (b.y0 + b.y1) / 2;
  return { label: `${label} [${(b.x0+dx).toFixed(0)}-${(b.x1+dx).toFixed(0)}]`, pieces: parts.map((p) => p.map(([x, y]) => [x + dx, y + dy])) };
}
export default () => [
  make("uniform", { h0: 196, ratio: 1.14, amps: [100, 100, 96], wc: [58, 58, 56], base: 0.78, tipIn: 0.2, tipOut: 0.3, attack: 0.5 }),
  make("growing out", { h0: 170, ratio: 1.24, amps: [74, 100, 122], wc: [50, 58, 64], base: 0.72, tipIn: 0.22, tipOut: 0.32, attack: 0.5 }),
  make("growing, gap 44", { h0: 168, ratio: 1.22, amps: [70, 98, 124], wc: [50, 58, 64], base: 0.72, tipIn: 0.22, tipOut: 0.32, attack: 0.5 }, 200, 44),
  make("decay (it1)", {}),
];
