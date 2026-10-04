// Variant A2: 3/4 woofer (5 pieces) + continuous 3-half-cycle ribbon wave.
import { CX, CY, buildWoofer, PLOOK, ribbon, bounds } from "./core.mjs";

export const P = {
  R: 214,
  roll: 0,
  wave: { hs: [205, 250, 300], amps: [118, 104, 70], wc: [62, 54, 40], wj: [0, 34, 26, 0], pk: [0.5, 0.5, 0.45], gap: 14, sign: 1, mEnd: [1.3, 1.0] },
  lipGap: 22,
};

export function build(p = P) {
  const look = { ...PLOOK, R: p.R, roll: p.roll };
  const w = buildWoofer({}, [0, 0], look);
  const lipB = bounds([w.lipHeavy]);
  const wv = ribbon({ xs: lipB.x1 + p.lipGap, ay: 0, ...p.wave });
  const parts = { plate: w.plate, fer: w.fer, lipThin: w.lipThin, lipHeavy: w.lipHeavy, cap: w.cap, w0: wv.parts[0], w1: wv.parts[1], w2: wv.parts[2] };
  const b = bounds(Object.values(parts));
  const dx = CX - (b.x0 + b.x1) / 2;
  const dy = CY - (b.y0 + b.y1) / 2;
  for (const k of Object.keys(parts)) parts[k] = parts[k].map(([x, y]) => [x + dx, y + dy]);
  return { parts, origin: [dx, dy] };
}
export const ORDER = ["plate", "w2", "fer", "w1", "lipThin", "lipHeavy", "cap", "w0"];
export default { pieces: () => { const { parts, origin } = build(); return ORDER.map((k) => ({ outline: parts[k], origin, meta: { role: k } })); } };
