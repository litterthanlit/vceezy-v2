// node cmp.mjs <out.png> <label=jsonOverrides> ...  — held stills of it6 with option overrides, big + 90px
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildKick } from "./kit2.mjs";
import { OPTS } from "./it6.mjs";
const [, , outPng, ...specs] = process.argv;
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (ps, w) => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="overflow:visible">${ps.map((p) => `<path fill="#1A1A1A" d="${d(p.outline)}"/>`).join("")}</svg>`;
const cells = specs.map((s) => {
  const [label, json] = s.split("=");
  const ps = buildKick({ ...OPTS, ...JSON.parse(json || "{}") });
  return `<div style="background:#fff;border:1px solid #eee;border-radius:12px;padding:10px;font:12px monospace;color:#777">${svg(ps, 480)}<div style="display:flex;gap:16px;align-items:center;padding:6px">${svg(ps, 90)}${svg(ps, 60)}<span>${label}</span></div></div>`;
});
const f = resolve(outPng + ".html");
writeFileSync(f, `<!doctype html><body style="margin:0;background:#FCFCFC"><div style="display:flex;flex-wrap:wrap;gap:10px;padding:12px;width:${3 * 512}px">${cells.join("")}</div>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(outPng)}`, `--window-size=${3 * 512 + 30},${Math.ceil(specs.length / 3) * 330 + 120}`, "file://" + f], { stdio: "ignore" });
console.log("ok");
