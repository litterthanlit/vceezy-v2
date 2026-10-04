// node mock.mjs out.png '<json look>' ... — raw (un-resampled) render of every part, incl. extras beyond 8
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
const { make } = await import("./concept.mjs?t=" + Date.now());
const [, , out, ...looks] = process.argv;
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const cells = looks.map((l) => {
  const m = make(JSON.parse(l));
  const { coneMeta, ...parts } = m.build({}, m.placement);
  const svg = (w, fg) => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595">${Object.values(parts).map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
  return `<div style="background:#fff;border:1px solid #eee;padding:6px"><div style="font:11px monospace">${l}</div>${svg(600, "#1A1A1A")}<div style="display:flex;gap:12px">${svg(90, "#1A1A1A")}<div style="background:#050a05">${svg(90, "#85FF89")}</div></div></div>`;
});
writeFileSync(out + ".html", `<!doctype html><body style="margin:0;display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding:8px;background:#FCFCFC">${cells.join("")}</body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=1000", `--screenshot=${resolve(out)}`, `--window-size=1260,${Math.ceil(looks.length / 2) * 400 + 20}`, `file://${resolve(out)}.html`], { stdio: "ignore" });
console.log("ok");
