import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import(pathToFileURL(KIT).href);
const [, , conceptPath, outArg] = process.argv;
const out = resolve(outArg); mkdirSync(out, { recursive: true });
const mod = (await import(pathToFileURL(resolve(conceptPath)).href + `?t=${Date.now()}`)).default;
const spec = typeof mod === "function" ? { pieces: mod } : mod;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const build = (pieces) => pieces.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const target = build(spec.pieces());
const poses = spec.poses ? spec.poses().map((ps) => ({ label: ps.label, pts: build(ps.pieces) })) : [];
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const lerp = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
const frameAt = (p) => target.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : lerp(logo[i], t, p)));
const svg = (pieces, w, fg = "#1A1A1A") => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
const css = `body{margin:0;background:#FCFCFC;font:500 13px/1.4 ui-sans-serif,system-ui;color:#1A1A1A}.cell{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:10px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px}.cap{font:11px ui-monospace,monospace;color:#6B6B6B}`;
function shoot(name, html, w, h) { const file = join(out, `${name}.html`); writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style>${html}`); execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${join(out, name + ".png")}`, `--window-size=${w},${h}`, `file://${file}`], { stdio: "ignore" }); }
const P = Array.from({ length: 16 }, (_, k) => +(k / 15).toFixed(3));
shoot("dense", `<div style="padding:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${P.map((p) => `<div class="cell">${svg(frameAt(p), 280)}<span class="cap">p=${p}</span></div>`).join("")}</div>`, 1240, 4 * 175 + 30);
// pose-to-pose straight lerp chain (as a naive runtime would), rest->...->rest
if (poses.length) {
  const chain = [...poses, poses[0]];
  const cells = [];
  for (let k = 0; k < chain.length - 1; k++) for (const t of [0, 0.5]) cells.push({ label: `${chain[k].label}${t ? "→" + chain[k + 1].label + " ½" : ""}`, pts: chain[k].pts.map((a, i) => lerp(a, chain[k + 1].pts[i], t)) });
  shoot("posechain", `<div style="padding:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${cells.map((c) => `<div class="cell">${svg(c.pts, 280)}<span class="cap">${c.label}</span></div>`).join("")}</div>`, 1240, Math.ceil(cells.length / 4) * 175 + 30);
  // 90px pose strip
  shoot("poses90", `<div style="padding:14px;display:flex;gap:24px;align-items:center">${poses.map((ps) => `${svg(ps.pts, 90)}<span class="cap">${ps.label}</span>`).join("")}</div>`, 900, 140);
}
// 90px transit strip
shoot("transit90", `<div style="padding:14px;display:flex;gap:14px;align-items:center">${P.filter((_, k) => k % 2 === 1 || k === 15).map((p) => svg(frameAt(p), 90)).join("")}</div>`, 1000, 140);
console.log("ok", out);
