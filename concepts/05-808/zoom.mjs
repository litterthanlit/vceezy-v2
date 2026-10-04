// node zoom.mjs <module> <out.png> '<params json>' x y w   (logo-space window)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [, , modPath, outPng, json, X, Y, Wd] = process.argv;
const mod = await import(pathToFileURL(resolve(modPath)).href + `?t=${Date.now()}`);
const pcs = mod.build(JSON.parse(json || "{}"));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const w = +Wd, h = w * 0.6;
const html = `<!doctype html><body style="margin:0;background:#fff"><div style="display:flex;gap:10px;padding:10px">
<svg width="600" height="360" viewBox="${X} ${Y} ${w} ${h}">${pcs.map((p) => `<path fill="#1A1A1A" d="${d(p.outline)}"/>`).join("")}</svg>
<svg width="600" height="360" viewBox="${X} ${Y} ${w} ${h}">${pcs.map((p, i) => `<path fill="hsl(${i * 45},70%,50%)" fill-opacity=".35" stroke="hsl(${i * 45},70%,30%)" stroke-width="${w / 600}" d="${d(p.outline)}"/>`).join("")}</svg></div>`;
const f = resolve(outPng + ".html");
writeFileSync(f, html);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outPng)}`, `--window-size=1230,380`, `file://${f}`], { stdio: "ignore" });
console.log("ok");
