// node frames.mjs concept.mjs out.png  — transit frames at bigger size (renderer-identical build)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , c, out, list] = process.argv;
const spec = (await import(pathToFileURL(resolve(c)).href + "?t=" + Date.now())).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const lerp = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
const P = (list || "0.1,0.25,0.4,0.5,0.6,0.7,0.8,0.9").split(",").map(Number);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const cells = P.map((p) => {
  const fr = target.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : lerp(logo[i], t, p)));
  return `<div style="display:inline-block;margin:6px;border:1px solid #eee;border-radius:10px;background:#fff"><svg width="300" height="133" viewBox="0 0 1341 595" style="overflow:visible;margin:30px 0"><rect x="0" y="0" width="1341" height="595" fill="none" stroke="#ddd" stroke-dasharray="8 8"/>${fr.map((q) => `<path fill="#1A1A1A" d="${d(q)}"/>`).join("")}</svg><div style="font:11px monospace;color:#888;text-align:center">p=${p}</div></div>`;
}).join("");
const f = resolve(out + ".html");
writeFileSync(f, `<body style="margin:0;background:#FCFCFC;width:1300px">${cells}</body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(out)}`, "--window-size=1300,470", "file://" + f], { stdio: "ignore" });
console.log("ok");
for (const p of P) {
  const fr = target.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : lerp(logo[i], t, p)));
  const all = fr.flat();
  console.log("p", p, "y", Math.min(...all.map((q) => q[1])).toFixed(0), Math.max(...all.map((q) => q[1])).toFixed(0), "x", Math.min(...all.map((q) => q[0])).toFixed(0), Math.max(...all.map((q) => q[0])).toFixed(0));
}
