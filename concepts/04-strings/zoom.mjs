// node zoom.mjs concept.mjs out.png — 1300px still + left-anchor crop at 3x
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , f, out] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const mod = (await import(pathToFileURL(resolve(f)).href + `?t=${Date.now()}`)).default;
const t = mod.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const paths = t.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("");
const html = `<!doctype html><body style="margin:0;background:#FCFCFC;display:flex;gap:20px;padding:20px">
<svg width="1000" height="444" viewBox="0 0 1341 595" style="background:#fff;outline:1px solid #eee">${paths}</svg>
<svg width="440" height="444" viewBox="60 240 330 333" style="background:#fff;outline:1px solid #eee">${paths}</svg></body>`;
const file = resolve(out.replace(/\.png$/, ".html"));
writeFileSync(file, html);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(out)}`, `--window-size=1500,690`, `file://${file}`], { stdio: "ignore" });
console.log(out);
