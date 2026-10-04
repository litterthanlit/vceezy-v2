#!/usr/bin/env node
// Closer look at a concept: 90/40px navbar sizes (light + dark), a 10-frame
// transit at 230px, and the poses at 300px — built exactly like the shared
// renderer (resample + align to the logo), in one tall window that headless
// Chrome does not crop.  node inspect.mjs <concept.mjs> <outDir>
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import(pathToFileURL(KIT).href);
const [, , conceptPath, outArg] = process.argv;
const out = resolve(outArg);
mkdirSync(out, { recursive: true });
const mod = (await import(pathToFileURL(resolve(conceptPath)).href + `?t=${Date.now()}`)).default;
const spec = typeof mod === "function" ? { pieces: mod } : mod;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const build = (pieces) => pieces.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const target = build(spec.pieces());
const poses = spec.poses ? spec.poses().map((ps) => ({ label: ps.label, pts: build(ps.pieces) })) : [];
const lerp = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
const frameAt = (p) => target.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : lerp(logo[i], t, p)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w, fg = "#1A1A1A") => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
const cell = (inner, cap, bg = "#fff") => `<div style="background:${bg};border:1px solid rgba(0,0,0,.06);border-radius:14px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:6px">${inner}<span style="font:11px ui-monospace,monospace;color:#6B6B6B">${cap}</span></div>`;
const P = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.85, 1];
const nav = (bg, fg) => `<div style="background:${bg};padding:14px 20px;border-radius:14px;display:flex;gap:24px;align-items:center">${svg(target, 90, fg)}${svg(logo, 90, fg)}${svg(target, 40, fg)}${svg(target, 160, fg)}</div>`;
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#FCFCFC;padding:18px;display:flex;flex-direction:column;gap:12px;width:1240px">
<div style="display:flex;gap:12px">${nav("#FCFCFC", "#1A1A1A")}${nav("#050a05", "#85FF89")}</div>
<div style="display:flex;gap:10px;flex-wrap:wrap">${P.map((p) => cell(svg(frameAt(p), 214), `p=${p}`)).join("")}</div>
<div style="display:flex;gap:10px;flex-wrap:wrap">${poses.map((ps) => cell(svg(ps.pts, 290), ps.label)).join("")}</div>
</body>`;
const file = join(out, "inspect.html");
writeFileSync(file, html);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${join(out, "inspect.png")}`, "--window-size=1280,1000", `file://${file}`], { stdio: "ignore" });
console.log(`wrote ${join(out, "inspect.png")}`);
