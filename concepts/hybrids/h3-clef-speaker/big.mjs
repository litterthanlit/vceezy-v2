// big pose / transit frames for close inspection
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , m, out, mode = "poses", w = "400"] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const mod = (await import(pathToFileURL(process.cwd() + "/" + m).href + "?t=" + Date.now())).default;
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const W = +w;
const svg = (ps, fg = "#1A1A1A", guide = false) => `<svg width="${W}" height="${Math.round((W * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;background:#fff;outline:1px solid #eee">${guide ? `<rect x="0" y="20" width="1341" height="555" fill="none" stroke="#f99" stroke-dasharray="6 6"/>` : ""}${ps.map((p, i) => `<path fill="${process.env.COLOR ? ["#e6194b","#3cb44b","#4363d8","#f58231","#911eb4","#42d4f4","#f032e6","#9A6324"][i] : fg}" fill-opacity="${process.env.COLOR ? 0.75 : 1}" d="${d(p)}"/>`).join("")}</svg>`;
const target = mod.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
let cells = [];
if (mode === "poses") cells = mod.poses().map((ps) => [ps.label, ps.pieces.map((p, i) => align(logo[i], resampleClosed(p.outline)))]);
else {
  const ps = (process.env.PS || "0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1").split(",").map(Number);
  cells = ps.map((p) => [`p=${p}`, target.map((t, i) => (mod.transit ? mod.transit(p, logo[i], t, i) : t))]);
}
const cols = Math.max(1, Math.floor(1600 / (W + 12)));
writeFileSync(out + ".html", `<!doctype html><body style="margin:0;background:#FCFCFC"><div style="display:flex;flex-wrap:wrap;gap:12px;padding:12px;width:${cols * (W + 12)}px">${cells.map(([l, ps]) => `<div style="font:11px monospace;color:#777">${svg(ps, "#1A1A1A", true)}${l}</div>`).join("")}</div>`);
const rows = Math.ceil(cells.length / cols);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=${cols * (W + 12) + 24},${rows * (Math.round((W * 595) / 1341) + 30) + 24}`, `file://${process.cwd()}/${out}.html`], { stdio: "ignore" });
