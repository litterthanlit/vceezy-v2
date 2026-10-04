// pop probe: index-free Hausdorff between consecutive frames (transit 1/200 p, beat 1/300 beat), endpoint deviation, bounds
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const mod = await import(pathToFileURL(resolve(process.argv[2])).href + "?t=" + Date.now());
const spec = mod.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const frameAt = (p) => target.map((t, i) => spec.transit(p, logo[i], t, i));
const beat = (t) => spec.build(mod.stateAt(t * 0.5)).map((p) => p.outline);
const area = (P) => { let a = 0; for (let k = 0; k < P.length; k++) { const [x0, y0] = P[k], [x1, y1] = P[(k + 1) % P.length]; a += x0 * y1 - x1 * y0; } return Math.abs(a / 2); };
const dens = (P) => { const o = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let j = 0; j < n; j++) o.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); } return o; };
const haus = (A, B) => { const a = dens(A), b = dens(B); const h = (X, Y) => { let m = 0; for (const p of X) { let d = Infinity; for (const q of Y) { const e = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (e < d) d = e; } if (d > m) m = d; } return Math.sqrt(m); }; return Math.max(h(a, b), h(b, a)); };
const cyc = (A, B) => { if (A.length !== B.length) return NaN; let best = Infinity; for (const cand of [B, [...B].reverse()]) for (let s = 0; s < B.length; s++) { let m = 0; for (let k = 0; k < A.length && m < best; k++) { const q = cand[(k + s) % B.length]; m = Math.max(m, Math.hypot(q[0] - A[k][0], q[1] - A[k][1])); } best = Math.min(best, m); } return best; };
const f0 = frameAt(0), f1 = frameAt(1);
console.log(`dev: p0 vs logo ${Math.max(...f0.map((P, i) => cyc(P, logo[i]))).toFixed(2)}; p1 vs target ${Math.max(...f1.map((P, i) => cyc(P, target[i]))).toFixed(2)}`);
const which = process.argv[3] ?? "both";
const bb = [1e9, -1e9, 1e9, -1e9];
const acc = (fr) => { for (const P of fr) for (const [x, y] of P) { bb[0] = Math.min(bb[0], x); bb[1] = Math.max(bb[1], x); bb[2] = Math.min(bb[2], y); bb[3] = Math.max(bb[3], y); } };
if (which !== "beat") {
  const N = 200; let prev = frameAt(0); const sp = [];
  for (let s = 1; s <= N; s++) { const p = s / N; const cur = frameAt(p); acc(cur); for (let i = 0; i < 8; i++) sp.push([haus(prev[i], cur[i]), p, i, area(cur[i])]); prev = cur; }
  sp.sort((a, b) => b[0] - a[0]);
  console.log(`transit haus/step top: ${sp.slice(0, 8).map(([h, p, i, a]) => `${h.toFixed(1)}@p${p.toFixed(3)}/pc${i}(${a.toFixed(0)})`).join(", ")}`);
  console.log(`transit bounds x ${bb[0].toFixed(0)}..${bb[1].toFixed(0)} y ${bb[2].toFixed(0)}..${bb[3].toFixed(0)}`);
}
if (which !== "transit") {
  bb[0] = 1e9; bb[1] = -1e9; bb[2] = 1e9; bb[3] = -1e9;
  const M = 300; let bp = beat(0); const bs = []; let cc = 0;
  for (let s = 1; s <= 2 * M; s++) { const t = s / M; const cur = beat(t); acc(cur); for (let i = 0; i < 8; i++) { if (cur[i].length !== bp[i].length) cc++; bs.push([haus(bp[i], cur[i]), t, i, area(bp[i]), area(cur[i])]); } bp = cur; }
  bs.sort((a, b) => b[0] - a[0]);
  console.log(`beat haus/step(1/300) top: ${bs.slice(0, 8).map(([h, t, i, a0, a]) => `${h.toFixed(1)}@t${t.toFixed(3)}/pc${i}(${a0.toFixed(0)}->${a.toFixed(0)})`).join(", ")}; count changes ${cc}`);
  // wrap check
  const a = beat(0.99999), b = beat(1.00001);
  console.log(`wrap max point jump ${Math.max(...a.map((P, i) => Math.max(...P.map((q, k) => Math.hypot(q[0] - b[i][k][0], q[1] - b[i][k][1]))))).toFixed(3)}`);
  console.log(`beat bounds x ${bb[0].toFixed(0)}..${bb[1].toFixed(0)} y ${bb[2].toFixed(0)}..${bb[3].toFixed(0)}`);
  console.log(`point counts ${beat(0.3).map((P) => P.length).join(",")}`);
}
