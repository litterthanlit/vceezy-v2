import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const m = await import(pathToFileURL(resolve(process.argv[2])).href);
const roles = m.clef.opt.order;
const aspect = (pts) => {
  const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
  let sxx = 0, syy = 0, sxy = 0;
  for (const [x, y] of pts) { sxx += (x - c[0]) ** 2; syy += (y - c[1]) ** 2; sxy += (x - c[0]) * (y - c[1]); }
  const tr = sxx + syy, det = sxx * syy - sxy * sxy;
  const l1 = tr / 2 + Math.sqrt(tr * tr / 4 - det), l2 = tr / 2 - Math.sqrt(tr * tr / 4 - det);
  // extent along principal axes
  const a = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
  const pu = pts.map((p) => (p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1]), pv = pts.map((p) => (p[0] - c[0]) * v[0] + (p[1] - c[1]) * v[1]);
  const eu = Math.max(...pu) - Math.min(...pu), ev = Math.max(...pv) - Math.min(...pv);
  return Math.max(eu, ev) / Math.min(eu, ev);
};
let worst = [0, 0];
for (let k = 0; k <= 500; k++) {
  const t = k / 1000;
  const ps = m.clef.build(m.hold(t));
  for (const r of ["dotHi", "dotLo"]) { const a = aspect(ps[roles.indexOf(r)].outline); if (a > worst[0]) worst = [a, t]; }
}
console.log("dot aspect: rest", aspect(m.default.pieces()[roles.indexOf("dotHi")].outline).toFixed(3), " worst over beat", worst[0].toFixed(3), "@t", worst[1]);
// slit width at rest: echo1 points vs curl (top, descent, tail)
const ps = m.default.pieces();
const e1 = ps[roles.indexOf("echo1")].outline;
const curl = ["top", "descent", "tail"].flatMap((r) => ps[roles.indexOf(r)].outline);
const n = e1.length;
const dists = e1.map((p) => Math.min(...curl.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
// middle portion of the echo: skip 15% at each tip (indices near 0, n/2, n)
const mid = dists.filter((_, j) => { const f = (j % (n / 2)) / (n / 2); return f > 0.15 && f < 0.85; });
console.log("slit (echo1 to curl) min over middle 70%:", Math.min(...mid).toFixed(1), "units; median", mid.sort((a, b) => a - b)[mid.length >> 1].toFixed(1));
