// node strip.mjs <concept.mjs> <out.png> [mode=transit|poses|zoom|bounds]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import(pathToFileURL(KIT).href);
const [, , cp, outRel, mode = "transit"] = process.argv;
const outPng = resolve(outRel);
const mod = (await import(pathToFileURL(resolve(cp)).href + `?t=${Date.now()}`)).default;
const spec = typeof mod === "function" ? { pieces: mod } : mod;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const build = (ps) => ps.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const target = build(spec.pieces());
const lerp = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
const frameAt = (p) => target.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : lerp(logo[i], t, p)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w, fg = "#1A1A1A", box = true) =>
  `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible;${box ? "outline:1px dashed #ccc" : ""}">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
let frames = [];
if (mode === "transit") frames = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((p) => [`p=${p}`, frameAt(p)]);
if (mode === "poses") frames = spec.poses().map((ps) => [ps.label, build(ps.pieces)]);
if (mode === "zoom") frames = [["held", target]];
const W = mode === "zoom" ? 1200 : 380;
const html = `<!doctype html><style>body{margin:0;background:#FCFCFC;font:12px monospace;color:#666}.g{display:flex;flex-wrap:wrap;gap:18px;padding:20px}.c{display:flex;flex-direction:column;gap:6px;align-items:center}</style><div class="g">${frames.map(([l, f]) => `<div class="c">${svg(f, W)}<span>${l}</span></div>`).join("")}</div>`;
writeFileSync(outPng + ".html", html);
const cols = Math.max(1, Math.floor(1240 / (W + 18)));
const rows = Math.ceil(frames.length / cols);
const H = rows * (Math.round((W * 595) / 1341) + 40) + 40;
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${outPng}`, `--window-size=${mode === "zoom" ? 1260 : 1240},${H}`, `file://${outPng}.html`], { stdio: "ignore" });
// bounds
const all = [target, ...(spec.poses ? spec.poses().map((ps) => build(ps.pieces)) : [])];
all.forEach((f, j) => {
  const xs = f.flat().map((q) => q[0]);
  const ys = f.flat().map((q) => q[1]);
  console.log(j === 0 ? "held" : `pose${j}`, Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0), "cx", ((Math.min(...xs) + Math.max(...xs)) / 2).toFixed(0));
});
