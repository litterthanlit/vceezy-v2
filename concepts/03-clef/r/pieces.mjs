// node pieces.mjs <module> <out.png> [viewBox] [opts json]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const [, , modArg, outArg, vb = "300 0 741 595", json = "{}"] = process.argv;
globalThis.CLEF_OPTS = JSON.parse(json);
const out = resolve(outArg);
const m = (await import(pathToFileURL(resolve(modArg)).href + "?x=" + Date.now())).default;
const cols = ["#e6194b88", "#3cb44b88", "#4363d888", "#f5823188", "#911eb488", "#46f0f088", "#f032e688", "#bcf60c88"];
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const ps = m.pieces();
const [, , W, H] = vb.split(" ").map(Number);
const html = `<!doctype html><body style="margin:0;background:#fff"><svg width="900" height="${Math.round(900 * H / W)}" viewBox="${vb}">${ps.map((p, i) => `<path fill="${cols[i]}" stroke="#000" stroke-width="${W / 900 * 0.6}" d="${d(p.outline)}"/>`).join("")}${ps.map((p, i) => `<text x="${p.origin[0]}" y="${p.origin[1]}" font-size="${W / 40}">${i}:${p.meta.role}</text>`).join("")}</svg>`;
writeFileSync(out + ".html", html);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=900,${Math.round(900 * H / W)}`, `file://${out}.html`], { stdio: "ignore" });
console.log(ps.map((p) => p.meta.role + ":" + p.outline.length).join(" "));
