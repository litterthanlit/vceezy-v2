// Motion judge film strips: dense transit + dense beat + frame-to-frame jump probe.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import(pathToFileURL(KIT).href);
const C = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/concepts/";
const OUT = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/judge-motion/";
const [, , id] = process.argv;
const imp = async (p) => import(pathToFileURL(C + p).href);
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const asOut = (ps) => ps.map((p) => (Array.isArray(p) ? p : p.outline));

// ---- per-concept adapters: spec + beat(t in beats 0..1) -> outlines
const A = {
  async h1() { const m = await imp("hybrids/h1-flanked/concept.mjs"); return { spec: m.default, beat: (t) => asOut(m.pieces(m.stateAt(t))) }; },
  async h2() { const m = await imp("hybrids/h2-perspective-plate/concept.mjs"); return { spec: m.default, beat: (t) => asOut(m.pieces(m.stateAt(t))) }; },
  async h3() { const m = await imp("hybrids/h3-clef-speaker/concept.mjs"); return { spec: m.default, beat: (t) => asOut(m.default.build(m.stateAt(t * 0.5))) }; },
  async h4() { const m = await imp("hybrids/h4-clef-of-crescents/concept.mjs"); return { spec: m.default, beat: (t) => asOut(m.clef.build(m.hold(t * 0.5))) }; },
  async h5() { const m = await imp("hybrids/h5-sub-808/concept.mjs"); return { spec: m.default, beat: (t) => asOut(m.pieces(m.stateAt(t))) }; },
  async h6() { const m = await imp("hybrids/h6-plate-unboxed/concept.mjs"); const d = m.default; return { spec: d, beat: (t) => asOut(d.live(d.stateAt(t))) }; },
  async "02"() { const m = await imp("02-perspective/refined.mjs"); return { spec: m.default, beat: (t) => asOut(m.pieces(m.stateAt(t))) }; },
  async "03"() { const m = await imp("03-clef/refined.mjs"); return { spec: m.default, beat: (t) => asOut(m.build(m.hold(t * 0.5))) }; },
  async "01"() {
    const m = await imp("01-driver/refined.mjs"); const d = m.default;
    const K = [[0, {}], [0.16, m.POSES[1][1]], [0.26, m.POSES[2][1]], [0.46, m.POSES[3][1]], [1, {}]];
    const keys = { cone: 1, deep: 1, cap: 1, swing: 0 };
    const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    return { spec: d, beat: (t) => { const u = t - Math.floor(t); let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; const e = sm((u - K[i][0]) / (K[i + 1][0] - K[i][0])); const k = {}; for (const [n, dv] of Object.entries(keys)) k[n] = (K[i][1][n] ?? dv) + ((K[i + 1][1][n] ?? dv) - (K[i][1][n] ?? dv)) * e; return asOut(m.build(d.opts, k)); } };
  },
};
const { spec, beat } = await A[id]();
const target = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const frameAt = (p) => target.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : t));
const area = (P) => { let a = 0; for (let k = 0; k < P.length; k++) { const [x0, y0] = P[k], [x1, y1] = P[(k + 1) % P.length]; a += x0 * y1 - x1 * y0; } return Math.abs(a / 2); };
// densify outline for hausdorff
const dens = (P) => { const o = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let j = 0; j < n; j++) o.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); } return o; };
const haus = (A, B) => { const a = dens(A), b = dens(B); const h = (X, Y) => { let m = 0; for (const p of X) { let d = Infinity; for (const q of Y) { const e = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (e < d) d = e; } if (d > m) m = d; } return Math.sqrt(m); }; return Math.max(h(a, b), h(b, a)); };
const cyc = (A, B) => { if (A.length !== B.length) return NaN; let best = Infinity; for (const cand of [B, [...B].reverse()]) for (let s = 0; s < B.length; s++) { let m = 0; for (let k = 0; k < A.length && m < best; k++) { const q = cand[(k + s) % B.length]; m = Math.max(m, Math.hypot(q[0] - A[k][0], q[1] - A[k][1])); } best = Math.min(best, m); } return best; };
const f0 = frameAt(0), f1 = frameAt(1), f9 = frameAt(0.999);
console.log(`[${id}] cyclic-tolerant dev: p0 vs logo ${Math.max(...f0.map((P, i) => cyc(P, logo[i]))).toFixed(2)}; p.999 vs target ${Math.max(...f9.map((P, i) => cyc(P, target[i]))).toFixed(2)}; p1 vs target ${Math.max(...f1.map((P, i) => cyc(P, target[i]))).toFixed(2)}`);
// transit hausdorff spikes
const N = 200; let prev = frameAt(0); const sp = [];
for (let s = 1; s <= N; s++) { const p = s / N; const cur = frameAt(p); for (let i = 0; i < 8; i++) { const h = haus(prev[i], cur[i]); sp.push([h, p, i, area(cur[i])]); } prev = cur; }
sp.sort((a, b) => b[0] - a[0]);
console.log(`  transit hausdorff/step(1/200) top: ${sp.slice(0, 6).map(([h, p, i, a]) => `${h.toFixed(1)}@p${p.toFixed(3)}/pc${i}(area ${a.toFixed(0)})`).join(", ")}`);
// beat hausdorff spikes, t in beats over 2 beats
const M = 300; let bp = beat(0); const bs = [];
for (let s = 1; s <= 2 * M; s++) { const t = s / M; const cur = beat(t); for (let i = 0; i < 8; i++) { const h = haus(bp[i], cur[i]); bs.push([h, t, i, area(cur[i]), area(bp[i])]); } bp = cur; }
bs.sort((a, b) => b[0] - a[0]);
console.log(`  beat hausdorff/step(1/300 beat) top: ${bs.slice(0, 6).map(([h, t, i, a, a0]) => `${h.toFixed(1)}@t${t.toFixed(3)}/pc${i}(area ${a0.toFixed(0)}->${a.toFixed(0)})`).join(", ")}`);
// per-frame point counts
const pc = beat(0.3).map((P) => P.length), pc2 = beat(0.31).map((P) => P.length);
console.log(`  beat point counts t.3 ${pc.join(",")} t.31 ${pc2.join(",")}`);
