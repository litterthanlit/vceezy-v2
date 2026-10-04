// Variant A: 3/4 woofer (5 pieces, from the perspective finalist) + a 3-half-cycle 808 wave.
import { CX, CY, buildWoofer, PLOOK, wave, bounds } from "./core.mjs";

export const P = {
  R: 214,
  roll: 0,
  wave: { h0: 190, grow: 1.32, amps: [128, 112, 86], ws: [64, 56, 44], gap: 14, sign: 1, skew: 0 },
  lipGap: 26, // space between heavy lip and first wave tip
};

export function build(p = P) {
  const look = { ...PLOOK, R: p.R, roll: p.roll };
  const w = buildWoofer({}, [0, 0], look);
  const lipB = bounds([w.lipHeavy]);
  const wv = wave({ xs: lipB.x1 + p.lipGap, ay: 0, ...p.wave });
  const parts = { plate: w.plate, fer: w.fer, lipThin: w.lipThin, lipHeavy: w.lipHeavy, cap: w.cap, w0: wv.parts[0], w1: wv.parts[1], w2: wv.parts[2] };
  const b = bounds(Object.values(parts));
  const dx = CX - (b.x0 + b.x1) / 2;
  const dy = CY - (b.y0 + b.y1) / 2;
  for (const k of Object.keys(parts)) parts[k] = parts[k].map(([x, y]) => [x + dx, y + dy]);
  return { parts, origin: [dx, dy] };
}

export const ORDER = ["plate", "w2", "fer", "w1", "lipThin", "lipHeavy", "cap", "w0"];

export default {
  pieces: () => {
    const { parts, origin } = build();
    return ORDER.map((k) => ({ outline: parts[k], origin, meta: { role: k } }));
  },
};
