import { CX, CY, transform } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
import { build, LOOK } from "../refined.mjs";
const C = [CX, CY], D = Math.PI / 180;
const polar = (r, deg, c = C) => [c[0] + r * Math.cos(deg * D), c[1] + r * Math.sin(deg * D)];
const disc = (r, c = C, n = 120) => Array.from({ length: n }, (_, i) => polar(r, (360 * i) / n, c));
const ringW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;
// generic band: outer radius fo(a), inner fi(a), over [a0,a1]
const band = (fo, fi, a0, a1, n = 400) => { const o = [], i = []; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; o.push(polar(fo(a), a)); i.push(polar(fi(a), a)); } return [...o, ...i.reverse()]; };
const env = (a, a0, a1, t) => Math.min(1, (a - a0) / t, (a1 - a) / t) ** 0.8;
const waves = build().slice(0, 4).map((p) => p.outline);
const W = (o) => waves.concat(o);
const V = [];
// 1 ring + small cap centred in opening
V.push(["1 ring smallcap", W([band(() => 200, (a) => 200 - ringW(a, 225, [12, 74]), 0, 360), disc(42, polar(25, 225))])]);
// 5 ring + 4 detached screw dots
V.push(["5 ring+screws", W([band(() => 186, (a) => 186 - ringW(a, 225, [12, 70]), 0, 360), disc(48, polar(22, 225)), ...[45, 135, 225, 315].map((t) => disc(15, polar(212, t)))])]);
// 6 thin rim (lit side) + fat roll crescent (shadow side), nested opposite
V.push(["6 rim+roll", W([
  band(() => 206, () => 192, 225 - 150, 225 + 150).map((p) => p), // placeholder replaced below
])]);
V.pop();
{
  const rim = band(() => 208, (a) => 208 - 16 * env(a, 225 - 120, 225 + 120, 40), 225 - 120, 225 + 120);
  const roll = band(() => 190, (a) => 190 - 80 * env(a, 45 - 140, 45 + 140, 70), 45 - 140, 45 + 140);
  V.push(["6 rim+roll", W([rim, roll, disc(50, polar(10, 225))])]);
}
// 7 slight 3/4 tilt: front ellipse ring + side wall crescent on the right
{
  const sx = 0.86;
  const front = transform(band(() => 200, (a) => 200 - ringW(a, 225, [12, 64]), 0, 360), { origin: C, scaleX: sx, dx: -18 });
  const wall = band(() => 200, () => 200, -90, 90).map(() => [0, 0]);
  // side wall: region between front ellipse right edge and a shifted ellipse
  const rimR = []; for (let k = 0; k <= 200; k++) { const a = -90 + 180 * k / 200; rimR.push([CX - 18 + 200 * sx * Math.cos(a * D) + 40 * Math.cos(a * D) ** 0.6 * 1, CY + 200 * Math.sin(a * D) * 0.97]); }
  const rimF = []; for (let k = 200; k >= 0; k--) { const a = -90 + 180 * k / 200; rimF.push([CX - 18 + 200 * sx * Math.cos(a * D) + 4, CY + 200 * Math.sin(a * D)]); }
  V.push(["7 tilt", W([front, [...rimR, ...rimF], transform(disc(48, polar(22, 225)), { origin: C, scaleX: sx, dx: -18 })])]);
}
// 8 alternation: roll crescent lower-right + cone shadow upper-left + cap
{
  const roll = band(() => 200, (a) => 200 - ringW(a, 225, [8, 70]), 0, 360);
  const cone = band((a) => 200 - ringW(a, 225, [8, 70]) - 14, (a) => 200 - ringW(a, 225, [8, 70]) - 14 - 40 * env(a, 225 - 110, 225 + 110, 60), 225 - 110, 225 + 110);
  V.push(["8 alternation", W([roll, cone, disc(44, polar(6, 225))])]);
}
// 9 ring + screws on the ring (dots knocked into the fat side?) — screws as dots sitting on a thin flange outside the roll at 4 diagonals, roll crescent
{
  const roll = band(() => 192, (a) => 192 - ringW(a, 225, [10, 72]), 0, 360);
  V.push(["9 roll+4 ears", W([roll, disc(46, polar(24, 225)), ...[45, 135, 225, 315].map((t) => band((a) => 236 - 0 * a, () => 200, t - 14, t + 14))])]);
}
export default V;
