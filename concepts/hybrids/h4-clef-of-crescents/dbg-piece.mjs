// node dbg-piece.mjs <module> <pieceIndex> <out.png> p0 p1 n
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , modPath, idxArg, outPng, p0 = 0, p1 = 1, nArg = 12] = process.argv;
const mod = (await import(pathToFileURL(resolve(modPath)).href)).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = mod.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const idx = idxArg.split(",").map(Number);
for (let i = 0; i < 8; i++) mod.transit(0, logo[i], target[i], i);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const n = +nArg;
let paths = "";
for (let k = 0; k < n; k++) {
  const p = +p0 + ((+p1 - +p0) * k) / (n - 1);
  for (const i of idx) {
    const pts = mod.transit(p, logo[i], target[i], i);
    paths += `<path d="${d(pts)}" fill="hsl(${(k / n) * 300},70%,50%)" fill-opacity="0.35" stroke="hsl(${(k / n) * 300},70%,35%)" stroke-width="1.5"/>`;
  }
}
const html = `<!doctype html><body style="margin:0;background:#fff"><svg width="1200" height="${Math.round(1200 * 795 / 1421)}" viewBox="-40 -100 1421 795"><rect width="1341" height="595" fill="none" stroke="#ccc" stroke-dasharray="8 8"/>${paths}</svg></body>`;
writeFileSync(outPng + ".html", html);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outPng)}`, `--window-size=1200,${Math.round(1200 * 795 / 1421)}`, "file://" + resolve(outPng + ".html")], { stdio: "ignore" });
console.log("ok");
