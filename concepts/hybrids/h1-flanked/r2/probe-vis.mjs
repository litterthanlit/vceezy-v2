const K = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const m = await import("../refined.mjs?t=" + Date.now());
const logo = K.logoPaths().map((d) => K.resampleClosed(K.flattenPath(d)));
const target = m.default.pieces().map((p, i) => K.align(logo[i], K.resampleClosed(p.outline)));
const tr = m.default.transit;
const area = (P) => { let a = 0; for (let k = 0; k < P.length; k++) { const [x0, y0] = P[k], [x1, y1] = P[(k + 1) % P.length]; a += x0 * y1 - x1 * y0; } return Math.abs(a / 2); };
const dens = (P) => { const o = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let j = 0; j < n; j++) o.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); } return o; };
const haus = (A, B) => { const a = dens(A), b = dens(B); const h = (X, Y) => { let mx = 0; for (const p of X) { let d = Infinity; for (const q of Y) { const e = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (e < d) d = e; } if (d > mx) mx = d; } return Math.sqrt(mx); }; return Math.max(h(a, b), h(b, a)); };
const beat = (t) => m.pieces(m.stateAt(t)).map((p) => p.outline);
const M = 300; let bp = beat(0); const bs = [];
for (let s = 1; s <= M; s++) { const t = s / M; const cur = beat(t); for (let i = 0; i < 8; i++) { const a0 = area(bp[i]), a1 = area(cur[i]); if (Math.min(a0, a1) > 50) bs.push([haus(bp[i], cur[i]), t, i, a0, a1]); } bp = cur; }
bs.sort((a, b) => b[0] - a[0]);
console.log("beat visible (area>50) haus/step(1/300) top:", bs.slice(0, 6).map(([h, t, i, a0, a1]) => `${h.toFixed(1)}@t${t.toFixed(3)}/pc${i}(${a0.toFixed(0)}->${a1.toFixed(0)})`).join(", "));
let tot = 0, sx = 0, sy = 0;
for (const P of target) { let a = 0, x = 0, y = 0; for (let k = 0; k < P.length; k++) { const [x0, y0] = P[k], [x1, y1] = P[(k + 1) % P.length]; const c = x0 * y1 - x1 * y0; a += c; x += (x0 + x1) * c; y += (y0 + y1) * c; } a /= 2; const cxp = x / (6 * a), cyp = y / (6 * a); tot += Math.abs(a); sx += cxp * Math.abs(a); sy += cyp * Math.abs(a); }
console.log("rest ink area", tot.toFixed(0), "(logo 182588); ink centroid offset from C:", (sx / tot - K.CX).toFixed(1), (sy / tot - K.CY).toFixed(1));
const xs = target.flat().map((p) => p[0]), ys = target.flat().map((p) => p[1]);
console.log("rest bounds x", Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), "y", Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0));
