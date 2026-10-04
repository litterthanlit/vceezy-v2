// node cmp.mjs out.png a.mjs b.mjs ... — side-by-side held stills (big + 90px) for comparing variants
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , outPng, ...mods] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (ps, w, fg = "#1A1A1A") => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block">${ps.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
let cells = "";
for (const m of mods) {
  const spec = (await import(pathToFileURL(resolve(m)).href + "?t=" + Date.now())).default;
  const t = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
  const poses = spec.poses ? spec.poses().map((ps) => ps.pieces.map((p, i) => align(logo[i], resampleClosed(p.outline)))) : [];
  cells += `<div style="background:#fff;border:1px solid #eee;border-radius:12px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:6px"><div style="font:12px monospace;color:#666">${m}</div>${svg(t, 560)}<div style="display:flex;gap:16px;align-items:center">${svg(t, 90)}${svg(t, 60)}${poses.map((p) => svg(p, 90)).join("")}</div><div style="display:flex;gap:16px;background:#050a05;padding:6px">${svg(t, 90, "#85FF89")}${poses.map((p) => svg(p, 90, "#85FF89")).join("")}</div></div>`;
}
const html = `<!doctype html><body style="margin:0;background:#FCFCFC;padding:10px;display:grid;grid-template-columns:repeat(${Math.min(mods.length, 3)},1fr);gap:10px">${cells}</body>`;
writeFileSync(outPng + ".html", html);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outPng)}`, `--window-size=${Math.min(mods.length, 3) * 600 + 20},${Math.ceil(mods.length / 3) * 460 + 20}`, `file://${resolve(outPng)}.html`], { stdio: "ignore" });
console.log("ok", outPng);
