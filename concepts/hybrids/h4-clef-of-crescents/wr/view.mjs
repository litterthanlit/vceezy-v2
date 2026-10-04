// node wr/view.mjs <module> <mode> <out.png> [opts]
//   mode held            big zoom of the rest pose (VB env: "x y w h")
//   mode p   VALS=...    transit frames at p values
//   mode t   VALS=...    hold frames at t (seconds) via mod.hold + mod.clef.build
//   mode poses           every pose
// env W (cell px), COLS, VB (viewBox), TINT=1 (colour pieces), GRID=1
import { execFileSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import(KIT);
const [, , modPath, mode, outPng] = process.argv;
const mod = await import(pathToFileURL(resolve(modPath)).href + "?t=" + Date.now());
const spec = mod.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const W = +(process.env.W || 400);
const VB = (process.env.VB || "0 0 1341 595").split(/\s+/).map(Number);
const H = Math.round((W * VB[3]) / VB[2]);
const PAL = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#42d4f4", "#f032e6", "#9A6324"];
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const grid = process.env.GRID ? `<rect x="0" y="0" width="1341" height="595" fill="none" stroke="#ccc" stroke-dasharray="6 6"/><line x1="0" y1="20" x2="1341" y2="20" stroke="#f99" stroke-width="1"/><line x1="0" y1="575" x2="1341" y2="575" stroke="#f99" stroke-width="1"/>` : "";
const fg = process.env.DARK ? "#85FF89" : "#1A1A1A";
const bg = process.env.DARK ? "#050a05" : "#fff";
const svg = (pieces, label) =>
  `<div style="display:inline-flex;flex-direction:column;align-items:center;margin:4px;background:${bg};border:1px solid #eee;border-radius:8px;padding:4px"><svg width="${W}" height="${H}" viewBox="${VB.join(" ")}" style="display:block">${grid}${pieces
    .map((p, i) => `<path fill="${process.env.TINT ? PAL[i] : fg}" fill-opacity="${process.env.TINT ? 0.8 : 1}" d="${d(p.outline ?? p)}"/>`)
    .join("")}</svg><span style="font:11px monospace;color:#666">${label}</span></div>`;
const vals = (process.env.VALS || "").split(",").filter(Boolean).map(Number);
let cells = [];
if (mode === "held") cells = [svg(target, "held")];
else if (mode === "p") cells = vals.map((p) => svg(target.map((t, i) => spec.transit(p, logo[i], t, i)), "p=" + p));
else if (mode === "t") cells = vals.map((t) => svg(mod.clef.build(mod.hold(t)), "t=" + t.toFixed(3)));
else if (mode === "poses") cells = [svg(target, "rest"), ...spec.poses().map((ps) => svg(ps.pieces, ps.label))];
else if (mode === "s90") {
  // true-size navbar check: 90px wide, plus x4 upscale of it
  cells = [];
}
const COLS = +(process.env.COLS || Math.max(1, Math.min(cells.length, Math.floor(1800 / (W + 22)))));
const rows = Math.ceil(cells.length / COLS);
const pw = COLS * (W + 22) + 10;
const ph = rows * (H + 40) + 10;
const html = `<!doctype html><body style="margin:0;background:#FCFCFC;width:${pw}px;padding:2px">${cells.join("")}</body>`;
const f = resolve(outPng) + ".html";
writeFileSync(f, html);
const tmp = resolve(outPng) + ".tmp.png";
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${tmp}`, `--window-size=${pw + 4},${ph + 160}`, "file://" + f], { stdio: "ignore" });
execFileSync("convert", [tmp, "-crop", `${pw + 4}x${ph + 4}+0+0`, "+repage", resolve(outPng)]);
unlinkSync(tmp);
console.log("ok", outPng);
