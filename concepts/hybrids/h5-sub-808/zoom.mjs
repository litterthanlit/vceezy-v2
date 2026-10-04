// node zoom.mjs listMod out.png x0 y0 w h  -> zoomed view (outline strokes in red, fill grey)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const [, , listMod, outPng, x0, y0, w, h] = process.argv;
const list = (await import(pathToFileURL(resolve(listMod)).href + `?t=${Date.now()}`)).default();
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const W = 600, H = Math.round(W * h / w);
const html = `<!doctype html><body style="margin:0;background:#fff;display:flex;flex-wrap:wrap;gap:8px">${list.map((v) => `<svg width="${W}" height="${H}" viewBox="${x0} ${y0} ${w} ${h}" style="border:1px solid #ddd">${v.pieces.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}</svg>`).join("")}</body>`;
const f = resolve(outPng + ".html");
writeFileSync(f, html);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outPng)}`, `--window-size=1240,${H * Math.ceil(list.length / 2) + 20}`, `file://${f}`], { stdio: "ignore" });
console.log("wrote", outPng);
