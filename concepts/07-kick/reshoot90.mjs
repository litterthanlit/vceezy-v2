// node reshoot90.mjs <outDir> — re-shoot still-90.png (the shared renderer's 80px window comes out blank)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
const { resampleClosed, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const out = resolve(process.argv[2]);
const { target } = JSON.parse(readFileSync(join(out, "frames.json"), "utf8"));
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (ps, w, fg = "#1A1A1A") => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${ps.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
const cap = (t, c = "#6B6B6B") => `<span style="font:11px ui-monospace,monospace;color:${c}">${t}</span>`;
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#FCFCFC">
<div style="padding:22px 24px;display:flex;gap:28px;align-items:center;border-bottom:1px solid rgba(0,0,0,.1)">${svg(target, 90)}${cap("90px · navbar")}${svg(logo, 90)}${cap("logo for scale")}</div>
<div style="padding:22px 24px;display:flex;gap:28px;align-items:center;background:#050a05">${svg(target, 90, "#85FF89")}${cap("90px · terminal", "#85FF89aa")}${svg(logo, 90, "#85FF89")}</div>`;
const f = join(out, "still-90.html");
writeFileSync(f, html);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${join(out, "still-90.png")}`, "--window-size=470,240", "file://" + f], { stdio: "ignore" });
console.log("ok", join(out, "still-90.png"));
