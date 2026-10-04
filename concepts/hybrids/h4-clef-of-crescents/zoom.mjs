// node zoom.mjs <module> <poseLabel|held> <out.png> [x0 y0 w h]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [, , modPath, label, outPng, x0 = 330, y0 = 0, w = 680, h = 595] = process.argv;
const mod = (await import(pathToFileURL(resolve(modPath)).href)).default;
const pieces = label === "held" ? mod.pieces() : mod.poses().find((p) => p.label === label).pieces;
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const W = 1000, H = Math.round((W * +h) / +w);
const html = `<!doctype html><body style="margin:0;background:#FCFCFC"><svg width="${W}" height="${H}" viewBox="${x0} ${y0} ${w} ${h}"><rect x="0" y="0" width="1341" height="595" fill="none" stroke="#ddd" stroke-dasharray="6 6"/>${pieces.map((p) => `<path fill="#1A1A1A" d="${d(p.outline)}"/>`).join("")}</svg></body>`;
writeFileSync(outPng + ".html", html);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outPng)}`, `--window-size=${W},${H}`, "file://" + resolve(outPng + ".html")], { stdio: "ignore" });
console.log("ok");
