// Variant B: side-view driver (plate, magnet, flared cone, heavy ")" surround) + 4-half-cycle ribbon wave.
import { CX, CY, brush, ribbon, bounds, swellAt, lerp } from "./core.mjs";
import { roundedPath, arc } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

export const P = {
  Rm: 205, // mouth half-height
  bulge: 46, // surround bow
  wS: 58, // surround weight
  neck: 62, // cone half-height at the magnet
  coneL: 150,
  mag: { w: 120, h: 112, r: 26 },
  plate: { w: 34, h: 150, r: 14 },
  gap: 14,
  wave: { hs: [150, 185, 225, 270], amps: [96, 88, 74, 52], wc: [56, 52, 46, 34], wj: [0, 30, 28, 22, 0], gap: 14, sign: 1, mEnd: [1.3, 1.0] },
  lipGap: 26,
};

const rrect = (x0, y0, x1, y1, r) => roundedPath([[(x0 + x1) / 2, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0], [(x0 + x1) / 2, y0]], r);

export function build(p = P) {
  // surround: a ")" arc through (0, -Rm), (bulge, 0), (0, Rm)
  const R = (p.Rm ** 2 + p.bulge ** 2) / (2 * p.bulge);
  const cxA = p.bulge - R;
  const a = (Math.asin(p.Rm / R) * 180) / Math.PI;
  const surround = brush(arc([cxA, 0], R, -a, a, 200), swellAt(p.wS, 0.5, 0.75));
  // cone: from the surround's inner face back to the neck; flanks flare (concave)
  const inner = (y) => cxA + Math.sqrt(R * R - y * y) - p.wS * 0.5 * Math.sqrt(Math.max(0, 1 - (y / p.Rm) ** 2)) ** 1 - p.gap;
  const xN = -p.coneL;
  const flank = (t) => lerp(p.neck, p.Rm * 0.9, t ** 1.8); // t 0 at neck -> 1 at mouth
  const top = [];
  const bot = [];
  const steps = 60;
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const h = flank(t);
    const x = lerp(xN, inner(h) - 2, t);
    top.push([x, -h]);
    bot.push([x, h]);
  }
  const front = [];
  for (let k = 1; k < 40; k++) {
    const y = lerp(-p.Rm * 0.9, p.Rm * 0.9, k / 40);
    front.push([inner(y), y]);
  }
  const cone = [...top, ...front, ...bot.reverse()];
  const mx1 = xN - p.gap;
  const magnet = rrect(mx1 - p.mag.w, -p.mag.h, mx1, p.mag.h, p.mag.r);
  const px1 = mx1 - p.mag.w - p.gap;
  const plate = rrect(px1 - p.plate.w, -p.plate.h, px1, p.plate.h, p.plate.r);
  const sb = bounds([surround]);
  const wv = ribbon({ xs: sb.x1 + p.lipGap, ay: 0, ...p.wave });
  const parts = { plate, magnet, cone, surround, w0: wv.parts[0], w1: wv.parts[1], w2: wv.parts[2], w3: wv.parts[3] };
  const b = bounds(Object.values(parts));
  const dx = CX - (b.x0 + b.x1) / 2;
  const dy = CY - (b.y0 + b.y1) / 2;
  for (const k of Object.keys(parts)) parts[k] = parts[k].map(([x, y]) => [x + dx, y + dy]);
  return { parts, origin: [dx, dy] };
}
export const ORDER = ["plate", "w3", "magnet", "w2", "cone", "w1", "surround", "w0"];
export default { pieces: () => { const { parts, origin } = build(); return ORDER.map((k) => ({ outline: parts[k], origin, meta: { role: k } })); } };
