// High-zoom render of the engine-resampled held shape (or a pose) for craft QA.
//   node zoomheld.mjs <concept.mjs> <out.png> [poseIndex] [x0 y0 w]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { engine } from "./lib.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const [, , mp, outArg, pi, x0 = "380", y0 = "0", w = "580"] = process.argv;
const spec = (await import(pathToFileURL(resolve(mp)).href + `?t=${Date.now()}`)).default;
const ps = pi && pi !== "-" ? spec.poses()[+pi].pieces : spec.pieces();
const pts = engine(ps);
const d = (p) => "M" + p.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const h = Math.round(+w * 595 / 580);
const W = 1100, Hh = Math.round(W * h / +w);
const html = `<!doctype html><body style="margin:0;background:#FCFCFC"><svg width="${W}" height="${Hh}" viewBox="${x0} ${y0} ${w} ${h}">${pts.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}</svg>`;
const f = resolve(outArg).replace(/\.png$/, ".html");
writeFileSync(f, html);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outArg)}`, `--window-size=${W},${Hh}`, `file://${f}`], { stdio: "ignore" });
console.log("wrote", outArg);
