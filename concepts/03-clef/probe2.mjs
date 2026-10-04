import { curvatureCurve } from "./lib.mjs";
const S = 118;
const [segs, th0, sx, sy] = [JSON.parse(process.argv[2]), +process.argv[3], +process.argv[4], +process.argv[5]];
const c = curvatureCurve([sx * S, sy * S], th0, segs.map(([l, a, b]) => [l * S, a / S, b / S]), 1);
const xs = c.map((p) => p[0] / S), ys = c.map((p) => p[1] / S);
const iy = ys.indexOf(Math.min(...ys)), ix = xs.indexOf(Math.max(...xs));
const at = (L) => { const p = c[Math.min(c.length - 1, Math.round(L * S))]; return `(${(p[0]/S).toFixed(2)},${(p[1]/S).toFixed(2)})`; };
console.log(`top (${xs[iy].toFixed(2)},${ys[iy].toFixed(2)}) right (${xs[ix].toFixed(2)},${ys[ix].toFixed(2)}) end (${xs.at(-1).toFixed(2)},${ys.at(-1).toFixed(2)}) @1 ${at(1)} @2 ${at(2)} @4.5 ${at(4.5)} @6 ${at(6)}`);
