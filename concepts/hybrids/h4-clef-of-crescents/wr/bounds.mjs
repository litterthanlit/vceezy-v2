import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const m = await import(pathToFileURL(resolve(process.argv[2])).href + "?t=" + Date.now());
let worst = { y0: [1e9], y1: [-1e9], x0: [1e9], x1: [-1e9] };
const roles = m.clef.opt.order;
for (let k = 0; k <= 500; k++) {
  const t = k / 1000;
  const ps = m.clef.build(m.hold(t));
  ps.forEach((p, i) => { for (const [x, y] of p.outline) {
    if (y < worst.y0[0]) worst.y0 = [y, t, roles[i]];
    if (y > worst.y1[0]) worst.y1 = [y, t, roles[i]];
    if (x < worst.x0[0]) worst.x0 = [x, t, roles[i]];
    if (x > worst.x1[0]) worst.x1 = [x, t, roles[i]];
  }});
}
console.log(Object.entries(worst).map(([k, v]) => `${k} ${v[0].toFixed(1)} @t${v[1]} ${v[2]}`).join(" | "));
const rest = m.default.pieces().flatMap((p) => p.outline);
console.log("rest y", Math.min(...rest.map((q) => q[1])).toFixed(1), Math.max(...rest.map((q) => q[1])).toFixed(1), "x", Math.min(...rest.map((q) => q[0])).toFixed(1), Math.max(...rest.map((q) => q[0])).toFixed(1));
