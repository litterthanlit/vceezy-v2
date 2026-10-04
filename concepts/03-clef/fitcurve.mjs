import { curvatureCurve } from "./lib.mjs";
const S = 1;
const T = { top: [0.78, -1.07], right: [2.04, 0.36], e45: [1.93, 0.95], e6: [1.02, 2.11], end: [-0.2, 2.62] };
let best = [1e9];
const R = (lo, hi, n) => Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
for (const PHI of [195, 200, 205])
  for (const k1 of R(30, 70, 9))
    for (const k2 of R(40, 64, 7))
      for (const k3 of R(28, 42, 8))
        for (const k4 of R(14, 26, 7))
          for (const L5 of [1.6, 1.75, 1.9]) {
            const r = 0.54 - 0.24;
            const st = [r * Math.cos((PHI * Math.PI) / 180), r * Math.sin((PHI * Math.PI) / 180)];
            const segs = [[0.9, 18, k1], [1.5, k1, k2], [1.6, k2, k3], [1.6, k3, k4], [L5, k4 - 2, k4 + 10]];
            const c = curvatureCurve(st, PHI + 90 - 360, segs, 0.02);
            const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
            const iy = ys.indexOf(Math.min(...ys)), ix = xs.indexOf(Math.max(...xs));
            const at = (L) => c[Math.min(c.length - 1, Math.round(L / 0.02))];
            const e = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
            const err = e([xs[iy], ys[iy]], T.top) + 2 * e([xs[ix], ys[ix]], T.right) + e(at(4.5), T.e45) + e(at(6), T.e6) + e(c.at(-1), T.end);
            if (err < best[0]) best = [err, PHI, JSON.stringify(segs.map((s) => s.map((v) => +v.toFixed(2))))];
          }
console.log(best);
