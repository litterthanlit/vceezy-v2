// side-by-side: held (400px) + 90px + dark for several variants
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , out, ...mods] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (ps, w, fg = "#1A1A1A") => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${ps.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
const cols = [];
for (const m of mods) {
  const mod = (await import(pathToFileURL(process.cwd() + "/" + m).href + "?t=" + Date.now())).default;
  const t = mod.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
  const poses = mod.poses ? mod.poses().map((ps) => ({ label: ps.label, pts: ps.pieces.map((p, i) => align(logo[i], resampleClosed(p.outline))) })) : [];
  cols.push(`<div style="display:flex;flex-direction:column;gap:10px;align-items:center;background:#fff;border-radius:14px;padding:12px;border:1px solid #eee">
  <div style="font:12px monospace;color:#666">${m}</div>${svg(t, 440)}
  <div style="display:flex;gap:16px;align-items:center">${svg(t, 90)}${svg(t, 60)}${svg(logo, 90)}</div>
  <div style="background:#050a05;padding:8px;border-radius:10px">${svg(t, 200, "#85FF89")}</div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">${poses.map((p) => `<div style="text-align:center;font:10px monospace;color:#888">${svg(p.pts, 140)}${p.label}</div>`).join("")}</div></div>`);
}
const W = mods.length * 480 + 40;
writeFileSync(out + ".html", `<!doctype html><body style="margin:0;background:#FCFCFC"><div style="display:flex;gap:14px;padding:16px">${cols.join("")}</div>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=${W},${process.env.HGT || 560}`, `file://${process.cwd()}/${out}.html`], { stdio: "ignore" });
