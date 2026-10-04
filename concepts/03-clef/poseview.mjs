// node poseview.mjs concept.mjs out.png '[{"label":"x","p":{...}}, ...]'
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , c, out, json] = process.argv;
const mod = await import(pathToFileURL(resolve(c)).href + "?t=" + Date.now());
const sets = JSON.parse(json);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const cells = sets.map(({ label, p }) => {
  const pcs = mod.build(p);
  const all = pcs.flatMap((q) => q.outline);
  const yb = [Math.min(...all.map((q) => q[1])), Math.max(...all.map((q) => q[1]))].map((v) => v.toFixed(0)).join("–");
  return `<div style="display:inline-block;margin:6px;border:1px solid #eee;border-radius:10px;background:#fff;padding:4px"><svg width="300" height="133" viewBox="0 0 1341 595" style="overflow:visible"><rect width="1341" height="595" fill="none" stroke="#ddd" stroke-dasharray="8 8"/>${pcs.map((q) => `<path fill="#1A1A1A" d="${d(resampleClosed(q.outline))}"/>`).join("")}</svg><div style="font:11px monospace;color:#888;text-align:center">${label} · y ${yb}</div></div>`;
}).join("");
const f = resolve(out + ".html");
writeFileSync(f, `<body style="margin:0;background:#FCFCFC;width:1300px">${cells}</body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(out)}`, "--window-size=1300,420", "file://" + f], { stdio: "ignore" });
console.log("ok");
