// node quick.mjs out.png a.mjs b.mjs ... — stills at 380px + 90px (and poses if any) in a grid, fast.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , out, ...files] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const build = (pieces) => pieces.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w, fg = "#1A1A1A") =>
  `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible;outline:1px dashed rgba(0,0,0,.06)">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
let rows = "";
let maxPoses = 0;
for (const f of files) {
  const mod = (await import(pathToFileURL(resolve(f)).href + `?t=${Date.now()}`)).default;
  const spec = typeof mod === "function" ? { pieces: mod } : mod;
  const t = build(spec.pieces());
  const poses = spec.poses ? spec.poses().map((p) => ({ label: p.label, pts: build(p.pieces) })) : [];
  maxPoses = Math.max(maxPoses, poses.length);
  rows += `<div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">
   <div style="width:120px;font:12px monospace;color:#666">${f.replace(/\.mjs$/, "")}</div>
   <div style="background:#fff;border-radius:12px;padding:10px">${svg(t, 380)}</div>
   <div style="background:#fff;border-radius:12px;padding:10px;display:flex;gap:12px;align-items:center">${svg(t, 90)}${svg(logo, 90)}</div>
   ${poses.map((p) => `<div style="background:#fff;border-radius:12px;padding:8px;text-align:center;font:10px monospace;color:#888">${svg(p.pts, 200)}${p.label}</div>`).join("")}
  </div>`;
}
const W = 120 + 400 + 230 + maxPoses * 230 + 80;
const H = files.length * 214 + 240;
const html = `<!doctype html><body style="margin:0;padding:20px;background:#F4F4F4">${rows}</body>`;
const file = resolve(out.replace(/\.png$/, ".html"));
writeFileSync(file, html);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(out)}`, `--window-size=${W},${H}`, `file://${file}`], { stdio: "ignore" });
console.log(out);
