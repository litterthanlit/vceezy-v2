// node preview.mjs out.png  <- reads variants from ./variants.json-like module (pv-list.mjs default export: [{label, pieces:[[x,y][]]}])
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const [, , listMod, outPng, wArg] = process.argv;
const list = (await import(pathToFileURL(resolve(listMod)).href + `?t=${Date.now()}`)).default();
const W = Number(wArg || 520);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (ps, w, fg = "#1A1A1A") => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${ps.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
const cols = Math.max(1, Math.floor(1216 / (W + 32)));
const html = `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#FCFCFC;font:11px ui-monospace,monospace;color:#6B6B6B}.g{display:grid;grid-template-columns:repeat(${cols},max-content);gap:10px;padding:12px}.c{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:6px;align-items:center}.r{display:flex;gap:18px;align-items:center}</style><div class=g>${list
  .map((v) => `<div class=c>${svg(v.pieces, W)}<div class=r>${svg(v.pieces, 90)}<span>${v.label}</span>${svg(v.pieces, 45)}</div></div>`)
  .join("")}</div>`;
const f = resolve(outPng + ".html");
writeFileSync(f, html);
const rows = Math.ceil(list.length / cols);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outPng)}`, `--window-size=1240,${Math.round(rows * (W * 0.444 + 100) + 60)}`, `file://${f}`], { stdio: "ignore" });
console.log("wrote", outPng);
