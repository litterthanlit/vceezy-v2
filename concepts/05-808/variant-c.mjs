// Variant C — "One-stroke 808": a single unbroken calligraphic stroke. It
// lands hard (a fast taper into full weight), swings through a huge first
// cycle, and as the pitch glides down the swings stretch out and the weight
// bleeds away into a long hairline tail. Eight overlapping segments of one
// centreline, so it reads seamless when held and can tear apart on a kick.
import { CX, CY, SPATIAL, param, slice, brushRange, tumble } from "./lib.mjs";

export const BASE = { x0: 60, x1: 1285, halves: 4.6, glide: 2.4, A0: 250, tau: 0.62, W: 84, attack: 0.05, ov: 0.02, phase0: 0 };

export function centreline(P) {
  const n = 1400;
  // frequency falls linearly from f0 to f0 / glide across the stroke
  const ratio = 1 / P.glide;
  const k = (P.halves * Math.PI) / ((1 + ratio) / 2);
  const pts = [];
  for (let j = 0; j <= n; j++) {
    const t = j / n;
    const phase = k * (t - ((1 - ratio) * t * t) / 2) + P.phase0;
    const env = Math.exp(-t / P.tau) * Math.min(1, t / 0.035 + 0.25);
    pts.push([P.x0 + (P.x1 - P.x0) * t, -env * Math.sin(phase)]);
  }
  const ys = pts.map((p) => p[1]);
  const top = Math.min(...ys);
  const bot = Math.max(...ys);
  const scale = P.A0 / Math.max(-top, bot);
  const mid = ((top + bot) / 2) * scale;
  return pts.map(([x, y]) => [x, CY + y * scale - mid]);
}

export function build(o = {}) {
  const P = { ...BASE, ...o };
  const C = param(centreline(P));
  const width = (s) => P.W * Math.min(1, s / P.attack) ** 0.6 * (1 - s) ** 0.85;
  const pieces = new Array(8);
  for (let i = 0; i < 8; i++) {
    const sa = Math.max(0, i / 8 - P.ov);
    const sb = Math.min(1, (i + 1) / 8 + P.ov);
    const c = slice(C, sa, sb, 160);
    pieces[SPATIAL[i]] = { outline: brushRange(c, width, sa, sb), origin: C.at((sa + sb) / 2), meta: { i } };
  }
  return pieces;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "coil", pieces: build({ x0: 220, x1: 1120, A0: 120, halves: 5.5, glide: 1.3 }) },
    { label: "KICK", pieces: build({ x0: 110, x1: 1230, A0: 268, halves: 5.2, glide: 1.6, W: 96, tau: 0.9 }) },
    { label: "glide", pieces: build({ x0: 30, x1: 1310, A0: 170, halves: 3.6, glide: 3.4, W: 70, tau: 0.45 }) },
  ],
  transit: tumble({ lift: 40, pinch: 0.15 }),
};
