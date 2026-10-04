import { CX, CY, transform } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
import { build } from "../refined.mjs";
const C = [CX, CY], D = Math.PI / 180;
const ell = (rx, ry, a, c) => [c[0] + rx * Math.cos(a * D), c[1] + ry * Math.sin(a * D)];
const waves = build().slice(0, 4).map((p) => p.outline);
const W = (o) => waves.concat(o);
const V = [];
// tilt-back: front face ellipse rx R, ry k*R centred at c0; depth below
function tilt({ R = 205, k = 0.8, depth = 52, wl = 10, ws = 62, capR = 50, light = 235, capShift = 0.5, wall = true, innerLip = 0 }) {
  const c0 = [CX, CY - depth / 2];
  const pcs = [];
  // roll: outer edge = front ellipse; inner edge = ellipse inset by weight following light
  const o = [], i = [];
  const n = 400, a0 = 0.5;
  for (let s = 0; s <= n; s++) {
    const a = a0 + 360 * s / n;
    const w = wl + (ws - wl) * (1 - Math.cos((a - light) * D)) / 2;
    o.push(ell(R, R * k, a, c0)); i.push(ell(R - w, (R - w) * k, a, [c0[0], c0[1]]));
  }
  pcs.push([...o, ...i.reverse()]);
  if (wall) {
    // side wall: bottom half: front ellipse lower edge down to a back ellipse lower edge shifted by depth, slightly smaller
    const f = [], b = [];
    for (let s = 0; s <= 200; s++) { const a = 0 + 180 * s / 200; f.push(ell(R, R * k, a, c0)); }
    const rb = R * 0.9;
    for (let s = 200; s >= 0; s--) { const a = 0 + 180 * s / 200; b.push(ell(rb, rb * k, a, [c0[0], c0[1] + depth])); }
    // wall closes: front lower edge (0..180) then back lower edge (180..0)
    pcs.push([...f, ...b]);
  }
  const lw = 0;
  const cc = [c0[0] + (ws - wl) / 2 * capShift * Math.cos(light * D), c0[1] + (ws - wl) / 2 * capShift * k * Math.sin(light * D)];
  const cap = []; for (let s = 0; s < 120; s++) cap.push(ell(capR, capR * k, 360 * s / 120, cc));
  pcs.push(cap);
  return pcs;
}
V.push(["T1 k.8 d52", W(tilt({}))]);
V.push(["T2 k.72 d70", W(tilt({ k: 0.72, depth: 70 }))]);
V.push(["T3 k.85 d40", W(tilt({ k: 0.85, depth: 40, ws: 70 }))]);
V.push(["T4 nowall k.8", W(tilt({ wall: false }))]);
export default V;
