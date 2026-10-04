// node px90.mjs out.png a.mjs b.mjs ... — true 90px navbar renders, then the same pixels blown up 4x (pixelated)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , outPng, ...mods] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (ps, w, fg = "#1A1A1A") => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block">${ps.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
const rows = [];
for (const m of mods) {
  const spec = (await import(pathToFileURL(resolve(m)).href + "?t=" + Date.now())).default;
  const t = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
  rows.push({ m, t });
}
// 1x strip
const strip = (fg, bg) => `<div style="display:flex;gap:18px;padding:8px 12px;background:${bg};align-items:center">${rows.map((r) => svg(r.t, 90, fg)).join("")}${svg(logo, 90, fg)}</div>`;
writeFileSync(outPng + ".1x.html", `<!doctype html><body style="margin:0">${strip("#1A1A1A", "#FCFCFC")}${strip("#85FF89", "#050a05")}</body>`);
const w1 = rows.length * 108 + 130;
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=2000", `--screenshot=${resolve(outPng)}.1x.png`, `--window-size=${w1},260`, `file://${resolve(outPng)}.1x.html`], { stdio: "ignore" });
const b64 = (await import("node:fs")).readFileSync(resolve(outPng) + ".1x.png").toString("base64");
writeFileSync(outPng + ".html", `<!doctype html><body style="margin:0;background:#fff"><img src="data:image/png;base64,${b64}" style="width:${w1 * 4}px;image-rendering:pixelated;display:block"><div style="font:14px monospace;padding:6px">${rows.map((r) => r.m).join(" | ")} | logo</div></body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=2000", `--screenshot=${resolve(outPng)}`, `--window-size=${w1 * 4},${260 * 4 + 30}`, `file://${resolve(outPng)}.html`], { stdio: "ignore" });
console.log("ok");
