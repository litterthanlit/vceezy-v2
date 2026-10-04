// node variants.mjs <out.png> — grid of look variants (640 + 90px)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
const M = await import("./refined.mjs?t=" + Date.now());
const { resampleClosed } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const out = resolve(process.argv[2]);
const V = JSON.parse(process.argv[3]);
const deep = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) ? deep(a[k] || {}, b[k]) : b[k]; return o; };
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const cells = V.map(([label, ov, state]) => {
  const look = deep(M.LOOK, ov);
  const c = M.placeFor(look);
  const parts = M.build(state || {}, c, look);
  const ps = Object.values(parts).map((p) => resampleClosed(p, 128));
  const s = (w, fg = "#1A1A1A") => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block">${ps.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
  return `<div style="background:#fff;border:1px solid #eee;border-radius:10px;padding:6px;display:flex;flex-direction:column;align-items:center">${s(590)}<div style="display:flex;gap:14px;align-items:center;padding:6px">${s(90)}<span style="font:11px monospace;color:#888">${label}</span></div></div>`;
});
const html = out + ".html";
writeFileSync(html, `<!doctype html><body style="margin:0;background:#FCFCFC;padding:8px;display:grid;grid-template-columns:repeat(2,1fr);gap:8px;width:1220px">${cells.join("")}</body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=1240,${Math.ceil(V.length / 2) * 400 + 20}`, `file://${html}`], { stdio: "ignore" });
