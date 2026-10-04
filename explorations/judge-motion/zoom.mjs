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
const mode = process.argv[3]; const vals = process.argv[4].split(",").map(Number); const tag = process.argv[5] || mode;
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w) => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${pieces.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}</svg>`;
const W = 600;
const html = `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#FCFCFC;font:12px monospace;color:#666}.g{display:grid;grid-template-columns:repeat(3,${W}px);gap:8px;padding:10px}.c{background:#fff;border:1px solid #eee;padding:4px;text-align:center}</style><div class=g>${vals.map((v) => `<div class=c>${svg(mode === "p" ? frameAt(v) : beat(v), W - 10)}${mode}=${v}</div>`).join("")}</div>`;
const f = join(OUT, `${id}-z-${tag}.html`); writeFileSync(f, html);
const rows = Math.ceil(vals.length / 3);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${join(OUT, id + "-z-" + tag + ".png")}`, `--window-size=${3 * (W + 8) + 20},${rows * 300 + 120}`, `file://${f}`], { stdio: "ignore" });
console.log("ok", tag);
