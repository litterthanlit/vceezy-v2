// node cmp.mjs out.png a.mjs b.mjs ...  -> held stills + 90px + 40px side by side
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import(pathToFileURL(KIT).href);
const [, , outRel, ...files] = process.argv;
const out = resolve(outRel);
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w, fg = "#1A1A1A") => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
const cells = [];
for (const f of files) {
  const mod = (await import(pathToFileURL(resolve(f)).href + `?t=${Date.now()}`)).default;
  const spec = typeof mod === "function" ? { pieces: mod } : mod;
  const t = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
  cells.push(`<div style="background:#fff;border:1px solid #eee;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px;align-items:center">${svg(t, 560)}<div style="display:flex;gap:24px;align-items:center">${svg(t, 90)}${svg(t, 48)}<div style="background:#050a05;padding:8px;border-radius:8px">${svg(t, 90, "#85FF89")}</div></div><span style="font:11px monospace;color:#888">${f}</span></div>`);
}
writeFileSync(out + ".html", `<!doctype html><body style="margin:0;background:#FCFCFC"><div style="display:flex;flex-wrap:wrap;gap:14px;padding:14px">${cells.join("")}</div>`);
const rows = Math.ceil(files.length / 2);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=1240,${rows * 400 + 30}`, `file://${out}.html`], { stdio: "ignore" });
