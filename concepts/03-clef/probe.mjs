import { curvatureCurve, polyLength } from "./lib.mjs";
const S = 118;
const segs = JSON.parse(process.argv[2]);
const th0 = +process.argv[3];
const c = curvatureCurve([0, 0], th0, segs.map(([l, a, b]) => [l * S, a / S, b / S]));
const xs = c.map((p) => p[0] / S), ys = c.map((p) => p[1] / S);
console.log("len", (polyLength(c) / S).toFixed(2), "minY", Math.min(...ys).toFixed(2), "at x", xs[ys.indexOf(Math.min(...ys))].toFixed(2), "maxX", Math.max(...xs).toFixed(2), "at y", ys[xs.indexOf(Math.max(...xs))].toFixed(2), "end", xs.at(-1).toFixed(2), ys.at(-1).toFixed(2));
let acc = 0; segs.forEach(([l]) => { acc += l; const i = Math.round((acc * S)); const p = c[Math.min(i, c.length - 1)]; console.log(" seg end", (p[0] / S).toFixed(2), (p[1] / S).toFixed(2)); });
