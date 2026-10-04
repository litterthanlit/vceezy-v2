// node strip.mjs <concept.mjs> <out.png> [cols] [w] [--poses]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , cp, outPng, colsArg = "6", wArg = "300", flag] = process.argv;
const mod = (await import(pathToFileURL(resolve(cp)).href + `?t=${Date.now()}`)).default;
const spec = typeof mod === "function" ? { pieces: mod } : mod;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const build = (ps) => ps.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const target = build(spec.pieces());
const lerp = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
const frameAt = (p) => target.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : lerp(logo[i], t, p)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const W = +wArg, cols = +colsArg;
const svg = (ps, label) => `<div style="background:#fff;border:1px solid #eee;border-radius:10px;padding:8px;text-align:center;font:11px monospace;color:#888"><svg width="${W}" height="${Math.round(W * 595 / 1341)}" viewBox="0 0 1341 595" style="overflow:visible">${ps.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}</svg><br>${label}</div>`;
let cells;
if (flag === "--poses") cells = spec.poses().map((ps) => svg(build(ps.pieces), ps.label));
else { const n = cols * 2; cells = Array.from({ length: n }, (_, k) => { const p = k / (n - 1); return svg(frameAt(p), "p=" + p.toFixed(2)); }); }
const html = `<!doctype html><body style="margin:0;background:#FCFCFC"><div style="display:grid;grid-template-columns:repeat(${cols},auto);gap:8px;padding:12px">${cells.join("")}</div>`;
const f = outPng + ".html"; writeFileSync(f, html);
const rows = Math.ceil(cells.length / cols);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outPng)}`, `--window-size=${Math.round(cols * (W + 26) + 24)},${Math.round(rows * (W * 0.444 + 62) + 40)}`, "file://" + resolve(f)], { stdio: "ignore" });
console.log("ok", outPng);
