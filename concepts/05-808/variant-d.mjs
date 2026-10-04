// Variant D — "808 swings": the decaying, gliding 808 sine of C, but cut at
// its crests and troughs into eight brush swings. Each swing is a logo
// crescent pulled into an S: pointed where the wave turns, heaviest on the
// steep fall through the axis. The wave pinches to a hairline at every peak.
import { CX, CY, SPATIAL, brush, tumble } from "./lib.mjs";

export const BASE = { x0: 70, x1: 1275, glide: 2.6, A0: 245, tau: 0.75, W0: 86, wTau: 1.1, minW: 0, power: 0.75 };

// phase boundaries: rise (0 → π/2), then 7 swings peak → peak
const BOUNDS = [0, ...Array.from({ length: 8 }, (_, k) => Math.PI / 2 + k * Math.PI)];

export function build(o = {}) {
  const P = { ...BASE, ...o };
  const PH = BOUNDS[8];
  // phase(t) with frequency falling linearly to f0/glide: phase = k (t - (1-r) t²/2)
  const r = 1 / P.glide;
  const k = PH / (1 - (1 - r) / 2);
  const tOf = (ph) => {
    // invert phase(t) = ph   (quadratic)
    const a = (k * (1 - r)) / 2;
    if (a < 1e-9) return ph / k;
    return (k - Math.sqrt(k * k - 4 * a * ph)) / (2 * a);
  };
  const env = (t) => Math.exp(-t / P.tau);
  const y = (t) => -env(t) * Math.sin(k * (t - ((1 - r) * t * t) / 2));
  // normalise so the first crest has height A0 and the bbox is centred
  const samples = Array.from({ length: 801 }, (_, j) => y(j / 800));
  const top = Math.min(...samples);
  const bot = Math.max(...samples);
  const sc = P.A0 / -top;
  const off = CY - ((top + bot) / 2) * sc;
  const X = (t) => P.x0 + (P.x1 - P.x0) * t;
  const pieces = new Array(8);
  for (let i = 0; i < 8; i++) {
    const t0 = tOf(BOUNDS[i]);
    const t1 = tOf(BOUNDS[i + 1]);
    const steps = 160;
    const c = Array.from({ length: steps + 1 }, (_, j) => {
      const t = t0 + ((t1 - t0) * j) / steps;
      return [X(t), off + y(t) * sc];
    });
    const wMax = P.W0 * Math.exp(-((t0 + t1) / 2) / P.wTau);
    // rise: pointed at the attack, swelling up to the first crest; swings: pointed at both peaks
    const prof = i === 0 ? (s) => wMax * 0.75 * Math.sin(Math.PI * s) ** P.power : (s) => P.minW + (wMax - P.minW) * Math.sin(Math.PI * s) ** P.power;
    pieces[SPATIAL[i]] = { outline: brush(c, prof), origin: c[steps >> 1], meta: { i } };
  }
  return pieces;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "coil", pieces: build({ x0: 230, x1: 1110, A0: 120, glide: 1.3 }) },
    { label: "KICK", pieces: build({ x0: 120, x1: 1220, A0: 268, glide: 1.7, W0: 98, tau: 1.1 }) },
    { label: "glide", pieces: build({ x0: 30, x1: 1310, A0: 170, glide: 4, W0: 72, tau: 0.5 }) },
  ],
  transit: tumble({ lift: 40, pinch: 0.15 }),
};
