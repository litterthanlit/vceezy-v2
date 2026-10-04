// node compare.mjs <module> <out.png> '<json [{label, ...params}]>' [cols] [w]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [, , modPath, outPng, json, colsArg, wArg] = process.argv;
const mod = await import(pathToFileURL(resolve(modPath)).href + `?t=${Date.now()}`);
const sets = JSON.parse(json);
const cols = +(colsArg || 2);
const W = +(wArg || 560);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w, fg = "#1A1A1A", dbg = false) =>
  `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible;${dbg ? "outline:1px dashed #ddd" : ""}">${pieces
    .map((p, i) => `<path fill="${fg}" ${dbg ? `fill-opacity="0.55" stroke="hsl(${i * 45},70%,40%)" stroke-width="2"` : ""} d="${d(p.outline)}"/>`)
    .join("")}</svg>`;
const cells = sets.map((s) => {
  const { label, debug, ...params } = s;
  const pcs = mod.build(params);
  return `<div style="background:#fff;border:1px solid #0001;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;align-items:center">
  ${svg(pcs, W, "#1A1A1A", !!debug)}
  <div style="display:flex;gap:18px;align-items:center">${svg(pcs, 90)}<span style="font:11px monospace;color:#666">${label}</span></div></div>`;
});
const html = `<!doctype html><body style="margin:0;background:#FCFCFC"><div style="display:grid;grid-template-columns:repeat(${cols},${W + 26}px);gap:12px;padding:14px">${cells.join("")}</div>`;
const f = resolve(outPng + ".html");
writeFileSync(f, html);
const rows = Math.ceil(sets.length / cols);
const h = 120 + rows * (Math.round((W * 595) / 1341) + 80);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outPng)}`, `--window-size=${cols * (W + 38) + 30},${h}`, `file://${f}`], { stdio: "ignore" });
console.log("ok", outPng);
