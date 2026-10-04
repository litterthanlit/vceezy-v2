// node preview.mjs <module.mjs> <outDir> — QA renders: zoom (+tint), 90px strip, dense transit, hold loop, metrics
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths, signedArea } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , c, outDir] = process.argv;
const out = resolve(outDir); mkdirSync(out, { recursive: true });
const M = await import(pathToFileURL(resolve(c)).href + "?t=" + Date.now());
const spec = M.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const build = (ps) => ps.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const target = build(spec.pieces());
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (ps, w, fg = "#1A1A1A", extra = "") => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${extra}${ps.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
const tint = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#46f0f0", "#f032e6", "#9a6324"];
const css = `body{margin:0;background:#FCFCFC;font:500 12px ui-sans-serif,system-ui;color:#1A1A1A}.cell{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:10px;padding:6px;display:flex;flex-direction:column;align-items:center;gap:2px}.cap{font:11px ui-monospace,monospace;color:#6B6B6B}`;
function shoot(name, html, w, h) { const file = join(out, `${name}.html`); writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style>${html}`); execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${join(out, name + ".png")}`, `--window-size=${w},${h}`, `file://${file}`], { stdio: "ignore" }); }
const frame = `<rect x="0" y="20" width="1341" height="555" fill="none" stroke="#ddd" stroke-dasharray="6 6"/>`;
// zoom + tint
const tinted = `<svg width="1240" height="550" viewBox="0 0 1341 595" style="display:block">${frame}${target.map((p, i) => `<path fill="${tint[i]}" fill-opacity=".65" d="${d(p)}"/>`).join("")}</svg>`;
shoot("zoom", `<div style="padding:10px">${svg(target, 1240, "#1A1A1A", frame)}${tinted}</div>`, 1260, 1130);
// 90px strip (navbar), real canvas
const lerp = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
const poses = spec.poses ? spec.poses().map((ps) => ({ label: ps.label, pts: build(ps.pieces) })) : [];
shoot("s90", `<div style="padding:18px 24px;display:flex;gap:26px;align-items:center;border-bottom:1px solid rgba(0,0,0,.1)">${svg(target, 90)}<span class="cap">90px</span>${svg(logo, 90)}<span class="cap">logo</span>${poses.map((p) => svg(p.pts, 90) + `<span class="cap">${p.label}</span>`).join("")}</div><div style="padding:18px 24px;display:flex;gap:26px;align-items:center;background:#050a05">${svg(target, 90, "#85FF89")}${svg(logo, 90, "#85FF89")}${poses.map((p) => svg(p.pts, 90, "#85FF89")).join("")}</div>`, 1000, 300);
// dense transit
const frameAt = (p) => target.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : lerp(logo[i], t, p)));
const P = Array.from({ length: 16 }, (_, k) => +(k / 15).toFixed(3));
shoot("dense", `<div style="padding:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${P.map((p) => `<div class="cell">${svg(frameAt(p), 280)}<span class="cap">p=${p}</span></div>`).join("")}</div>`, 1240, 4 * 176 + 30);
shoot("transit90", `<div style="padding:14px;display:flex;gap:14px;align-items:center">${P.filter((_, k) => k % 2 === 1 || k === 15).map((p) => svg(frameAt(p), 90)).join("")}</div>`, 1000, 300);
// hold loop (parametric, 2 beats)
if (M.stateAt) {
  const T = Array.from({ length: 16 }, (_, k) => +(k / 8).toFixed(3));
  const fr = T.map((t) => ({ t, pts: build(M.pieces(M.stateAt(t))) }));
  shoot("hold", `<div style="padding:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${fr.map((f) => `<div class="cell">${svg(f.pts, 280)}<span class="cap">beat ${f.t}</span></div>`).join("")}</div>`, 1240, 4 * 176 + 30);
  shoot("hold90", `<div style="padding:14px;display:flex;gap:14px;align-items:center">${fr.slice(0, 9).map((f) => svg(f.pts, 90)).join("")}</div>`, 1000, 300);
}
// metrics
const all = target.flat();
const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
let A = 0, cx = 0, cy = 0;
for (const pc of target) { const a = signedArea(pc); const s = Math.sign(a) || 1; const n = pc.length; for (let k = 0; k < n; k++) { const p = pc[k], q = pc[(k + 1) % n]; const cr = (p[0] * q[1] - q[0] * p[1]) * s; A += cr / 2; cx += (p[0] + q[0]) * cr / 6; cy += (p[1] + q[1]) * cr / 6; } }
console.log("bbox x", Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), "y", Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0), "ink", A.toFixed(0), "centroid", (cx / A).toFixed(0), (cy / A).toFixed(0));
for (const ps of poses) { const a = ps.pts.flat(); const ys2 = a.map((p) => p[1]); const xs2 = a.map((p) => p[0]); console.log(ps.label, "x", Math.min(...xs2).toFixed(0), Math.max(...xs2).toFixed(0), "y", Math.min(...ys2).toFixed(0), Math.max(...ys2).toFixed(0)); }
