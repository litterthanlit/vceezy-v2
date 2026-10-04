// Rasterise each variant at true navbar size (90px wide logo box) on light and
// dark, then enlarge the pixels 4x (nearest-neighbour) with ImageMagick.
//   node zoom90.mjs <out.png> <variants.mjs>
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { engine, LOGO } from "./lib.mjs";

const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const [, , outArg, varArg] = process.argv;
const out = resolve(outArg);
const list = (await import(pathToFileURL(resolve(varArg)).href + `?t=${Date.now()}`)).default;
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, fg) => `<svg width="90" height="40" viewBox="0 0 1341 595" style="display:block;flex:none">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
const rows = list.map((v) => {
  const pts = v.raw ? v.pieces().map((p) => p.outline) : engine(v.pieces());
  return `<div style="display:flex;height:48px;align-items:center"><div style="background:#FCFCFC;padding:4px;display:flex;gap:8px">${svg(pts, "#1A1A1A")}${svg(LOGO, "#1A1A1A")}</div><div style="background:#050a05;padding:4px">${svg(pts, "#85FF89")}</div><div style="width:4px"></div></div>`;
});
const f = out.replace(/\.png$/, ".html");
writeFileSync(f, `<!doctype html><body style="margin:0;background:#fff">${rows.join("")}</body>`);
const raw = out.replace(/\.png$/, ".raw.png");
const H = list.length * 48;
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--screenshot=${raw}`, `--window-size=800,${H + 160}`, `file://${f}`], { stdio: "ignore" });
execFileSync("convert", [raw, "-crop", `300x${H}+0+0`, "+repage", "-filter", "point", "-resize", "400%", out]);
console.log("wrote", out, list.map((v, i) => `${i}:${v.label}`).join(" | "));
