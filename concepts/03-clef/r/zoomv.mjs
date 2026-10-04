// node zoomv.mjs <module> <out.png> <viewBox> '<json variants>'
import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs"; import { resolve } from "node:path"; import { pathToFileURL } from "node:url";
const CH = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const [, , modArg, outArg, vb, json] = process.argv; const out = resolve(outArg);
const vars = JSON.parse(json); const cells = []; let n = 0;
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
for (const v of vars) { globalThis.CLEF_OPTS = v; const m = (await import(pathToFileURL(resolve(modArg)).href + "?z=" + n++)).default;
  cells.push(`<div><svg width="440" height="440" viewBox="${vb}" style="background:#fff">${m.pieces().map((p) => `<path fill="#1a1a1a" d="${d(p.outline)}"/>`).join("")}</svg><div style="font:11px monospace">${v.label ?? ""}</div></div>`); }
writeFileSync(out + ".html", `<!doctype html><body style="margin:0;display:flex;gap:8px;padding:8px;background:#eee">${cells.join("")}`);
execFileSync(CH, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=${vars.length * 448 + 16},480`, `file://${out}.html`], { stdio: "ignore" });
