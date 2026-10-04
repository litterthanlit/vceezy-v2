// node zoom.mjs <concept.mjs> <out.png> [poseIndex]  — big render of the held shape (or a pose) with piece tint for QA
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [, , c, out, pose] = process.argv;
const m = (await import(pathToFileURL(resolve(c)).href + "?t=" + Date.now())).default;
const ps = pose === undefined ? m.pieces() : m.poses()[+pose].pieces;
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const cols = ["#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A"];
const tint = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#46f0f0", "#f032e6", "#9a6324"];
const svg = (fill) => `<svg width="1300" height="577" viewBox="0 0 1341 595" style="display:block;background:#FCFCFC"><rect x="0" y="20" width="1341" height="555" fill="none" stroke="#ddd" stroke-dasharray="6 6"/>${ps.map((p, i) => `<path fill="${fill[i]}" fill-opacity="${fill === tint ? 0.6 : 1}" d="${d(p.outline)}"/>`).join("")}</svg>`;
const html = resolve(out + ".html");
writeFileSync(html, `<!doctype html><body style="margin:0">${svg(cols)}${svg(tint)}</body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(out)}`, "--window-size=1300,1154", `file://${html}`], { stdio: "ignore" });
