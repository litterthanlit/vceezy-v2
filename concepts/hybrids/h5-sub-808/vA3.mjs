// Variant A3: 3/4 woofer (5 pieces) + chirped 808 wave (3 half-cycles).
import { CX, CY, buildWoofer, PLOOK, chirp, bounds } from "./core.mjs";

export const P = {
  R: 200,
  roll: 0,
  wave: { n: 3, h0: 228, ratio: 1.22, amps: [112, 100, 70], wc: [70, 62, 48], base: 0.55, fat: 0.05, lean: 0, gap: 14, tipIn: 0.32, tipOut: 0.7 },
  lipGap: 20,
};

export function build(p = P, state = {}) {
  const look = { ...PLOOK, R: p.R, roll: p.roll };
  const w = buildWoofer(state, [0, 0], look);
  const lipB = bounds([w.lipHeavy]);
  const wv = chirp({ xs: lipB.x1 + p.lipGap, ay: 0, ...p.wave });
  const parts = { plate: w.plate, fer: w.fer, lipThin: w.lipThin, lipHeavy: w.lipHeavy, cap: w.cap, w0: wv.parts[0], w1: wv.parts[1], w2: wv.parts[2] };
  const b = bounds(Object.values(parts));
  const dx = CX - (b.x0 + b.x1) / 2;
  const dy = CY - (b.y0 + b.y1) / 2;
  for (const k of Object.keys(parts)) parts[k] = parts[k].map(([x, y]) => [x + dx, y + dy]);
  return { parts, origin: [dx, dy] };
}
export const ORDER = ["plate", "w2", "fer", "w1", "lipThin", "lipHeavy", "cap", "w0"];
export default { pieces: () => { const { parts, origin } = build(); return ORDER.map((k) => ({ outline: parts[k], origin, meta: { role: k } })); } };
