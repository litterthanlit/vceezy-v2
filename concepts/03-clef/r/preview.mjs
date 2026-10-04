// node preview.mjs <module> <out.png> '<json array of opts>' [labels...]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import(KIT);
import { resolve } from "node:path";
const [, , modArg, outArg, json] = process.argv; const mod = resolve(modArg), out = resolve(outArg);
const variants = JSON.parse(json || "[{}]");
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w, fg = "#1A1A1A", vb = "0 0 1341 595") => { const [, , W, H] = vb.split(" ").map(Number); return `<svg width="${w}" height="${Math.round((w * H) / W)}" viewBox="${vb}" style="display:block">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`; };
const cells = [];
let n = 0;
for (const v of variants) {
  globalThis.CLEF_OPTS = v.opts ?? v;
  const m = (await import(pathToFileURL(mod).href + `?v=${n++}`)).default;
  const t = m.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
  cells.push(`<div style="background:#fff;border:1px solid #eee;border-radius:12px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:6px">
   ${svg(t, 560, "#1A1A1A", "300 0 741 595")}
   <div style="display:flex;gap:14px;align-items:center">${svg(t, 90)}${svg(logo, 90)}<div style="background:#050a05;padding:6px">${svg(t, 90, "#85FF89")}</div><div style="background:#050a05;padding:6px">${svg(t, 160, "#85FF89")}</div></div>
   <div style="font:11px monospace;color:#666">${v.label ?? JSON.stringify(v).slice(0, 80)}</div></div>`);
}
const cols = Math.min(3, cells.length);
const html = `<!doctype html><body style="margin:0;background:#FCFCFC"><div style="padding:12px;display:grid;grid-template-columns:repeat(${cols},590px);gap:10px">${cells.join("")}</div>`;
writeFileSync(out + ".html", html);
const rows = Math.ceil(cells.length / cols);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=${cols * 600 + 24},${rows * 640 + 24}`, `file://${out}.html`], { stdio: "ignore" });
console.log("ok", out);
