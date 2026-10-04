// Round-1 variants of "Front plate, unboxed" (static comparison only).
//   L0 / R0          basket halves "( )", pointed tips at 12 and 6 o'clock
//   L1 R1 L2 R2      four screw lugs at the diagonals
//   L3               surround: one brush loop, open at the lit side (an ensō)
//   R3               dust cap
import { C, CX, CY } from "./lib.mjs";
import { polar, disc, arcStroke, swellAt, ringW, clamp01 } from "./lib.mjs";

export const BASE = {
  Rb: 232, // basket centreline radius
  wb: 24, // basket max weight
  bPow: 0.55,
  bGap: 2.5, // degrees each side of 12/6 o'clock left open between the halves' tips
  bPeak: 0.5,
  lugR: 236, // lug centre radius
  lugr: 30, // lug radius
  lugA: [225, 315, 135, 45], // L1 R1 L2 R2 → TL TR BL BR
  sR: 190, // surround outer radius
  sW: [26, 76], // weight [lit, shadow]
  light: 225,
  sGap: 9, // half-angle of the open highlight at the lit side
  sTip: 0.1, // fraction of the stroke over which each tip tapers
  sAlign: "outer",
  capR: 62,
  capOff: [0, 0],
  capMode: "disc", // or "crescent"
  capBite: 0.42, // crescent: offset of the bite (fraction of capR)
  capBiteR: 0.86, // crescent: radius of the bite (fraction of capR)
};

const tipTaper = (s, t, p = 0.65) => Math.min(1, s / t, (1 - s) / t) ** p;

export function surround(o, k = {}) {
  const R = o.sR * (k.cone ?? 1);
  const light = o.light + (k.swing ?? 0);
  const W = [o.sW[0] * (k.thin ?? 1), o.sW[1] * (k.deep ?? 1)].map((v) => v * (k.cone ?? 1));
  const a0 = light + o.sGap;
  const a1 = light + 360 - o.sGap;
  return arcStroke(R, a0, a1, (s, a) => ringW(a, light, W) * tipTaper(s, o.sTip), { n: 360, align: o.sAlign });
}

export function basketHalf(o, side) {
  const g = o.bGap;
  const [a0, a1] = side < 0 ? [270 - g, 90 + g] : [-90 + g, 90 - g];
  return arcStroke(o.Rb, a0, a1, swellAt(o.wb, o.bPeak, o.bPow), { n: 240 });
}

export function cap(o, k = {}) {
  const r = o.capR * (k.cap ?? 1);
  const c = [CX + o.capOff[0], CY + o.capOff[1]];
  if (o.capMode === "disc") return disc(c, r, 200);
  // crescent dome: the disc minus a bite toward the light (circle-circle intersection)
  const dd = o.capBite * r;
  const br = o.capBiteR * r;
  const bc = polar(dd, o.light, c);
  const a = (r * r - br * br + dd * dd) / (2 * dd);
  const t = Math.acos(Math.max(-1, Math.min(1, a / r))) / (Math.PI / 180);
  const P1 = polar(r, o.light + t, c);
  const P2 = polar(r, o.light - t, c);
  const angB = (q) => Math.atan2(q[1] - bc[1], q[0] - bc[0]) / (Math.PI / 180);
  let b1 = angB(P2);
  let b0 = angB(P1);
  // bite arc from P2 back to P1 through the side facing away from the light
  while (b1 < b0) b1 += 360;
  const mid = (b0 + b1) / 2;
  const away = o.light + 180;
  const goesAway = Math.cos((mid - away) * Math.PI / 180) > 0;
  const outer = Array.from({ length: 161 }, (_, i) => polar(r, o.light + t + ((360 - 2 * t) * i) / 160, c));
  const n = 120;
  const bite = goesAway
    ? Array.from({ length: n + 1 }, (_, i) => polar(br, b1 - ((b1 - b0) * i) / n, bc))
    : Array.from({ length: n + 1 }, (_, i) => polar(br, b1 + ((360 - (b1 - b0)) * i) / n, bc));
  return [...outer, ...bite.slice(1, -1)];
}

export function build(opts = {}, k = {}) {
  const o = { ...BASE, ...opts };
  const p = new Array(8);
  p[0] = { outline: basketHalf(o, -1), origin: C, meta: { role: "basket", side: -1 } };
  p[1] = { outline: basketHalf(o, 1), origin: C, meta: { role: "basket", side: 1 } };
  [2, 3, 4, 5].forEach((i, j) => {
    const c = polar(o.lugR, o.lugA[j]);
    p[i] = { outline: disc(c, o.lugr, 160, o.lugA[j]), origin: c, meta: { role: "lug", angle: o.lugA[j] } };
  });
  p[6] = { outline: surround(o, k), origin: C, meta: { role: "surround" } };
  p[7] = { outline: cap(o, k), origin: C, meta: { role: "cap" } };
  return p;
}

export const make = (opts = {}) => ({ pieces: () => build(opts), opts: { ...BASE, ...opts } });
export default make();
