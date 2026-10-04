// node preview.mjs <module> <out.png> [w]  — renders the held shape + every pose large, plus transit frames
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const { resampleClosed, align, flattenPath, logoPaths } = await import(KIT);
const [, , modPath, outPng, wArg, mode] = process.argv;
const W = +(wArg || 420);
const COLS = +(process.env.COLS || (W > 500 ? 2 : W > 300 ? 3 : 4));
const mod = (await import(pathToFileURL(resolve(modPath)).href + "?t=" + Date.now())).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const build = (ps) => ps.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const COLORS = ["#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A"];
const tint = mode === "tint" || mode === "ptint";
const PAL = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#42d4f4", "#f032e6", "#9A6324"];
const svg = (pieces, w, label) => `<div style="display:inline-flex;flex-direction:column;align-items:center;margin:6px;background:#fff;border:1px solid #eee;border-radius:12px;padding:8px"><svg width="${w}" height="${Math.round((w * 795) / 1421)}" viewBox="-40 -100 1421 795"><rect x="0" y="0" width="1341" height="595" fill="none" stroke="#ddd" stroke-dasharray="8 8"/>${pieces.map((p, i) => `<path fill="${tint ? PAL[i] : "#1A1A1A"}" fill-opacity="${tint ? 0.75 : 1}" d="${d(p)}"/>`).join("")}</svg><span style="font:11px monospace;color:#666">${label}</span></div>`;
let cells = [svg(build(mod.pieces()), W, "held")];
if (mod.poses) for (const ps of mod.poses()) cells.push(svg(build(ps.pieces), W, ps.label));
if (mode === "transit" || mode === "tint") {
  const target = build(mod.pieces());
  const lerp = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
  cells = [];
  for (const p of (process.env.PS ? process.env.PS.split(",").map(Number) : [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1])) cells.push(svg(target.map((t, i) => (mod.transit ? mod.transit(p, logo[i], t, i) : lerp(logo[i], t, p))), W, "p=" + p));
}
const html = `<!doctype html><body style="margin:0;background:#FCFCFC;width:${(W + 30) * COLS + 20}px">${cells.join("")}</body>`;
writeFileSync(outPng + ".html", html);
const rows = Math.ceil(cells.length / COLS);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outPng)}`, `--window-size=${(W + 30) * COLS + 20},${Math.round(rows * (W * 0.56 + 50) + 20)}`, "file://" + resolve(outPng + ".html")], { stdio: "ignore" });
console.log("ok", outPng);
