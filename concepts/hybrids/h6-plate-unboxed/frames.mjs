// Big transit strip: frames at many p, each piece tinted so tangles are traceable.
//   node frames.mjs <concept.mjs> <out.png> [tint=1] [p list comma]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { engine, LOGO } from "./lib.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const [, , mp, outArg, tint = "1", plist = "0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1"] = process.argv;
const spec = (await import(pathToFileURL(resolve(mp)).href + `?t=${Date.now()}`)).default;
const target = engine(spec.pieces());
const P = plist.split(",").map(Number);
const cols = ["#1A1A1A", "#1A1A1A", "#c0392b", "#c0392b", "#2471a3", "#2471a3", "#7d3c98", "#27ae60"];
const names = ["L0", "R0", "L1", "R1", "L2", "R2", "L3", "R3"];
const lerp = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
const d = (p) => "M" + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const frame = (p) => target.map((t, i) => (spec.transit ? spec.transit(p, LOGO[i], t, i) : lerp(LOGO[i], t, p)));
const W = 300;
const cells = P.map((p) => `<div style="display:inline-block;margin:6px;background:#fff;border:1px solid #eee;border-radius:10px;padding:6px;text-align:center;font:11px monospace;color:#666"><svg width="${W}" height="${Math.round(W * 595 / 1341)}" viewBox="0 0 1341 595">${frame(p).map((f, i) => `<path fill="${tint === "1" ? cols[i] : "#1A1A1A"}" fill-opacity="${tint === "1" ? 0.85 : 1}" d="${d(f)}"/>`).join("")}</svg><br>p=${p}</div>`).join("");
const html = `<!doctype html><body style="margin:0;padding:8px;background:#FCFCFC;width:${4 * (W + 26)}px">${cells}<div style="font:11px monospace;color:#666;padding:6px">${names.map((n, i) => `<span style="color:${cols[i]}">${n}</span>`).join(" ")}</div></body>`;
const f = resolve(outArg).replace(/\.png$/, ".html");
writeFileSync(f, html);
const rows = Math.ceil(P.length / 4);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outArg)}`, `--window-size=${4 * (W + 26) + 16},${rows * 178 + 60}`, `file://${f}`], { stdio: "ignore" });
console.log("wrote", outArg);
// bounds report
let ymin = 1e9, ymax = -1e9, xmin = 1e9, xmax = -1e9;
for (let q = 0; q <= 1.0001; q += 0.02) for (const f of frame(q)) for (const [x, y] of f) { ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); }
console.log(`transit bounds x ${xmin.toFixed(0)}..${xmax.toFixed(0)} y ${ymin.toFixed(0)}..${ymax.toFixed(0)} (viewBox 0..1341 x 0..595)`);
