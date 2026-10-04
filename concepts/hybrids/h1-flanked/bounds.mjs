import M, { pieces, stateAt } from "./concept.mjs";
import { LOGO, engine } from "./lib.mjs";
const tgt = engine(M.pieces());
let bx = [1e9, -1e9], by = [1e9, -1e9];
for (let k = 0; k <= 200; k++) { const p = k / 200 * 1.0; tgt.forEach((t, i) => M.transit(p, LOGO[i], t, i).forEach(([x, y]) => { bx = [Math.min(bx[0], x), Math.max(bx[1], x)]; by = [Math.min(by[0], y), Math.max(by[1], y)]; })); }
console.log("transit bbox x", bx.map(Math.round), "y", by.map(Math.round));
bx = [1e9, -1e9]; by = [1e9, -1e9];
for (let k = 0; k <= 400; k++) { const st = stateAt(k / 100); pieces(st).forEach((p) => p.outline.forEach(([x, y]) => { bx = [Math.min(bx[0], x), Math.max(bx[1], x)]; by = [Math.min(by[0], y), Math.max(by[1], y)]; })); }
console.log("hold bbox x", bx.map(Math.round), "y", by.map(Math.round));
// p=0 exactness
const err = tgt.reduce((m, t, i) => Math.max(m, ...M.transit(0, LOGO[i], t, i).map(([x, y], k) => Math.hypot(x - LOGO[i][k][0], y - LOGO[i][k][1]))), 0);
const err1 = tgt.reduce((m, t, i) => Math.max(m, ...M.transit(0.99999, LOGO[i], t, i).map(([x, y], k) => Math.hypot(x - t[k][0], y - t[k][1]))), 0);
console.log("p=0 max err", err.toFixed(4), " p->1 max err", err1.toFixed(3));
// hold loop seam: state at t=0 vs t=1 (slots swapped)
const a = pieces(stateAt(0)), b = pieces(stateAt(1));
const sw = [1, 0, 3, 2];
let e = 0; for (let i = 0; i < 4; i++) { const j = [2, 3, 0, 1][i]; a[i].outline.forEach(([x, y], k) => {}); }
const bb = (o) => { const xs = o.map((p) => p[0]), ys = o.map((p) => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map((v) => v.toFixed(1)).join(","); };
console.log("t0 L0", bb(a[0].outline), " t1 L1", bb(b[2].outline)); console.log("t0 L1", bb(a[2].outline), " t1 L0", bb(b[0].outline));
