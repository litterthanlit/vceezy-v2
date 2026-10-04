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
const frameAt = (p) => target.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : t.map(([x, y], k) => [logo[i][k][0] + (x - logo[i][k][0]) * p, logo[i][k][1] + (y - logo[i][k][1]) * p])));

// ---- jump probe (transit)
const N = 400;
let prev = frameAt(0);
const jumps = Array.from({ length: 8 }, () => []);
for (let s = 1; s <= N; s++) {
  const p = s / N; const cur = frameAt(p);
  for (let i = 0; i < 8; i++) { let mx = 0; for (let k = 0; k < cur[i].length; k++) mx = Math.max(mx, Math.hypot(cur[i][k][0] - prev[i][k][0], cur[i][k][1] - prev[i][k][1])); jumps[i].push([mx, p]); }
  prev = cur;
}
const rep = jumps.map((js, i) => { const v = js.map((j) => j[0]).sort((a, b) => a - b); const med = v[v.length >> 1]; const top = [...js].sort((a, b) => b[0] - a[0]).slice(0, 2); return `piece${i}: med ${med.toFixed(1)} max ${top.map(([m, p]) => `${m.toFixed(1)}@${p.toFixed(3)}`).join(", ")}`; });
const endDev = (a, b) => Math.max(...a.flatMap((pc, i) => pc.map((q, k) => Math.hypot(q[0] - b[i][k][0], q[1] - b[i][k][1]))));
if(0)console.log(`[${id}] transit per-step(1/400) max displacement:\n  ` + rep.join("\n  "));
console.log(`  dev p=0 vs logo ${endDev(frameAt(0), logo).toFixed(2)}, p=1 vs target ${endDev(frameAt(1), target).toFixed(2)}, p=0.999 vs target ${endDev(frameAt(0.999), target).toFixed(2)}`);
// bounds over transit
let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
for (let s = 0; s <= 100; s++) for (const pc of frameAt(s / 100)) for (const [x, y] of pc) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
console.log(`  transit bounds x ${bx0.toFixed(0)}..${bx1.toFixed(0)} y ${by0.toFixed(0)}..${by1.toFixed(0)}`);

// ---- jump probe (beat), raw outlines, same point count required
const M = 600; let bp = beat(0); const bj = []; let cntChange = 0;
let hb = [1e9, -1e9, 1e9, -1e9];
for (let s = 1; s <= M * 2; s++) {
  const t = s / M; const cur = beat(t);
  let mx = 0, at = -1;
  for (let i = 0; i < 8; i++) { if (cur[i].length !== bp[i].length) { cntChange++; continue; } for (let k = 0; k < cur[i].length; k++) { const d = Math.hypot(cur[i][k][0] - bp[i][k][0], cur[i][k][1] - bp[i][k][1]); if (d > mx) { mx = d; at = i; } } }
  for (const pc of cur) for (const [x, y] of pc) { hb[0] = Math.min(hb[0], x); hb[1] = Math.max(hb[1], x); hb[2] = Math.min(hb[2], y); hb[3] = Math.max(hb[3], y); }
  bj.push([mx, t, at]); bp = cur;
}
const bv = bj.map((j) => j[0]).sort((a, b) => a - b);
console.log(`  beat(2 beats, dt=1/${M}) med step ${bv[bv.length >> 1].toFixed(2)}, top: ${[...bj].sort((a, b) => b[0] - a[0]).slice(0, 5).map(([m, t, i]) => `${m.toFixed(1)}@t${t.toFixed(3)}/pc${i}`).join(", ")}; point-count changes ${cntChange}`);
console.log(`  beat bounds x ${hb[0].toFixed(0)}..${hb[1].toFixed(0)} y ${hb[2].toFixed(0)}..${hb[3].toFixed(0)}`);

// ---- render
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w) => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${pieces.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}</svg>`;
const css = `body{margin:0;background:#FCFCFC;font:11px ui-monospace,monospace;color:#6B6B6B}.g{display:grid;gap:6px;padding:10px}.c{background:#fff;border:1px solid #eee;border-radius:8px;padding:4px;text-align:center}`;
const shoot = (name, html, w, h) => { const f = join(OUT, `${id}-${name}.html`); writeFileSync(f, `<!doctype html><meta charset=utf-8><style>${css}</style>${html}`); execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${join(OUT, id + "-" + name + ".png")}`, `--window-size=${w},${h}`, `file://${f}`], { stdio: "ignore" }); };
const W = 255;
const Ps = Array.from({ length: 21 }, (_, s) => s / 20);
shoot("transit", `<div class=g style="grid-template-columns:repeat(7,${W}px)">${Ps.map((p) => `<div class=c>${svg(frameAt(p), W - 10)}p=${p.toFixed(2)}</div>`).join("")}</div>`, 7 * (W + 6) + 20, 3 * 140 + 140);
const Ts = Array.from({ length: 21 }, (_, s) => s / 20);
shoot("beat", `<div class=g style="grid-template-columns:repeat(7,${W}px)">${Ts.map((t) => `<div class=c>${svg(beat(t), W - 10)}t=${t.toFixed(2)}b</div>`).join("")}</div>`, 7 * (W + 6) + 20, 3 * 140 + 140);
// fine kick zoom: t around the kick
const Z = { h1: [0.1, 0.5], h2: [0.14, 0.54], h3: [0.0, 0.5], h4: [0.0, 0.5], h5: [0.12, 0.7], h6: [0.12, 0.52], "02": [0.14, 0.54], "03": [0, 0.5], "01": [0.1, 0.5] }[id];
const Zs = Array.from({ length: 14 }, (_, s) => Z[0] + ((Z[1] - Z[0]) * s) / 13);
shoot("kick", `<div class=g style="grid-template-columns:repeat(7,${W}px)">${Zs.map((t) => `<div class=c>${svg(beat(t), W - 10)}t=${t.toFixed(3)}b</div>`).join("")}</div>`, 7 * (W + 6) + 20, 2 * 140 + 140);
console.log("rendered");
