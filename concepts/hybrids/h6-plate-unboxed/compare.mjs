// Side-by-side still comparison of variants, engine-resampled (128 pts/piece).
//   node compare.mjs <out.png> <variants.mjs>   (variants.mjs default-exports [{label, pieces: () => P[8]}])
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { engine, LOGO, area } from "./lib.mjs";

const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const [, , outArg, varArg, wArg] = process.argv;
const out = resolve(outArg);
const list = (await import(pathToFileURL(resolve(varArg)).href + `?t=${Date.now()}`)).default;
const W = Number(wArg ?? 380);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w, fg = "#1A1A1A", crop = true) => {
  const vb = crop ? "330 0 681 595" : "0 0 1341 595";
  const vw = crop ? 681 : 1341;
  return `<svg width="${w}" height="${Math.round((w * 595) / vw)}" viewBox="${vb}" style="display:block;overflow:visible">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
};
const cells = list.map((v) => {
  const pts = v.raw ? v.pieces().map((p) => p.outline) : engine(v.pieces());
  const ink = pts.reduce((s, p) => s + area(p), 0);
  return `<div class="cell">${svg(pts, W)}<div style="display:flex;gap:14px;align-items:center">${svg(pts, 90, "#1A1A1A", false)}${svg(LOGO, 90, "#1A1A1A", false)}<div style="background:#050a05;padding:6px;border-radius:6px">${svg(pts, 90, "#85FF89", false)}</div></div><span class="cap">${v.label} · ink ${(ink / 1000).toFixed(0)}k</span></div>`;
});
const cols = Math.min(list.length, Number(process.env.COLS ?? 3));
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#FCFCFC;font:500 13px/1.4 system-ui}
.grid{display:grid;grid-template-columns:repeat(${cols},${W + 28}px);gap:12px;padding:16px}
.cell{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:14px;padding:14px;display:flex;flex-direction:column;align-items:center;gap:10px}
.cap{font:11px ui-monospace,monospace;color:#6B6B6B}</style><div class="grid">${cells.join("")}</div>`;
const file = out.replace(/\.png$/, ".html");
writeFileSync(file, html);
const rows = Math.ceil(list.length / cols);
const h = 32 + rows * (Math.round((W * 595) / 681) + 110);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=${cols * (W + 40) + 30},${h}`, `file://${file}`], { stdio: "ignore" });
console.log("wrote", out);
