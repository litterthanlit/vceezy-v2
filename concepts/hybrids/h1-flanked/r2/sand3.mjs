import { CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
import { build } from "../refined.mjs";
const C = [CX, CY], D = Math.PI / 180;
const polar = (r, deg, c = C) => [c[0] + r * Math.cos(deg * D), c[1] + r * Math.sin(deg * D)];
const disc = (r, c = C, n = 120) => Array.from({ length: n }, (_, i) => polar(r, (360 * i) / n, c));
const ringW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;
const smax = (a, b, k) => (a + b + Math.sqrt((a - b) ** 2 + k * k)) / 2;
const waves = build().slice(0, 4).map((p) => p.outline);
const W = (o) => waves.concat(o);
// radius of a rounded square (half side s, corner radius c, rotated 45° so corners at diagonals... corners at 45,135..) along ray a
function rsq(a, s, c) {
  // square axis-aligned: corners at 45°. ray direction
  const dx = Math.abs(Math.cos(a * D)), dy = Math.abs(Math.sin(a * D));
  // binary search along ray for boundary of rounded square
  let lo = 0, hi = 2 * s;
  for (let it = 0; it < 40; it++) {
    const m = (lo + hi) / 2, x = m * dx, y = m * dy;
    const qx = Math.max(x - (s - c), 0), qy = Math.max(y - (s - c), 0);
    const inside = Math.hypot(qx, qy) <= c && x <= s && y <= s;
    if (inside) lo = m; else hi = m;
  }
  return lo;
}
function driverRing({ R = 200, w = [12, 74], light = 225, sq = null, k = 30, split = true }) {
  const half = (a0, a1) => { const o = [], i = []; const n = 500; for (let s = 0; s <= n; s++) { const a = a0 + (a1 - a0) * s / n; const d = Math.min(a - a0, a1 - a) ; const env = Math.min(1, d / 8) ** 0.5; let ro = R; if (sq) ro = smax(R, rsq(a, sq.s, sq.c), k); o.push(polar(ro, a)); i.push(polar(R - ringW(a, light, w) * env, a)); } return [...o, ...i.reverse()]; };
  return [half(90 - 14, 270 + 14), half(-90 - 14, 90 + 14)];
}
const cap = (r, sh = 0.55, w = [12, 74], light = 225) => disc(r, polar(((w[1] - w[0]) / 2) * sh, light));
const V = [];
V.push(["S1 s170 c50", W([...driverRing({ sq: { s: 168, c: 52 } }), cap(52)])]);
V.push(["S2 s160 c64", W([...driverRing({ sq: { s: 162, c: 66 } }), cap(52)])]);
V.push(["S3 s176 c40", W([...driverRing({ sq: { s: 174, c: 40 }, k: 24 }), cap(50)])]);
V.push(["S4 s150 c40 thin", W([...driverRing({ sq: { s: 156, c: 34 }, k: 40, R: 196, w: [10, 66] }), cap(48)])]);
export default V;
