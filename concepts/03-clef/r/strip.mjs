// node strip.mjs <module> <out.png> [frames=24] [cols=6]
import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs"; import { resolve } from "node:path"; import { pathToFileURL } from "node:url";
const CH = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , modArg, outArg, nf = "24", nc = "6"] = process.argv; const out = resolve(outArg);
const m = (await import(pathToFileURL(resolve(modArg)).href + "?s=" + Date.now())).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = m.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const N = +nf, C = +nc; const cells = [];
const cols = ["#1a1a1a"];
for (let f = 0; f < N; f++) { const p = f / (N - 1); const fr = target.map((t, i) => m.transit(p, logo[i], t, i));
  cells.push(`<div style="background:#fff;border:1px solid #eee;border-radius:8px;padding:4px"><svg width="${1200 / C - 14}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${fr.map((q) => `<path fill="#1a1a1a" d="${d(q)}"/>`).join("")}</svg><div style="font:10px monospace;color:#888">p=${p.toFixed(3)}</div></div>`); }
writeFileSync(out + ".html", `<!doctype html><body style="margin:0;background:#FCFCFC"><div style="padding:8px;display:grid;grid-template-columns:repeat(${C},1fr);gap:6px;width:1200px">${cells.join("")}</div>`);
const rowH = Math.round((1200 / C - 14) * 595 / 1341) + 30;
execFileSync(CH, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=1220,${Math.ceil(N / C) * (rowH + 6) + 20}`, `file://${out}.html`], { stdio: "ignore" });
console.log("ok");
