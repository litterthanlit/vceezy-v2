#!/usr/bin/env node
// Re-renders still-90.png for an out dir (the shared renderer's 420x80 window
// comes out blank in headless Chrome). Navbar-sized 90px icon next to the logo,
// light + dark, shot at 3x device scale so the pixels can be inspected.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, flattenPath, logoPaths } = await import(pathToFileURL(KIT).href);
const out = resolve(process.argv[2]);
const { target } = JSON.parse(readFileSync(join(out, "frames.json"), "utf8"));
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w, fg) => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`;
const row = (bg, fg, cap) => `<div style="padding:14px 22px;background:${bg};display:flex;gap:26px;align-items:center;font:11px ui-monospace,monospace;color:${cap}">${svg(target, 90, fg)}<span>90px</span>${svg(logo, 90, fg)}<span>logo</span>${svg(target, 40, fg)}<span>40px</span></div>`;
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#FCFCFC">${row("#FCFCFC", "#1A1A1A", "#6B6B6B")}${row("#050a05", "#85FF89", "#85FF89aa")}</body>`;
const file = join(out, "still-90.html");
writeFileSync(file, html);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=3", `--screenshot=${join(out, "still-90.png")}`, "--window-size=440,140", `file://${file}`], { stdio: "ignore" });
console.log(`wrote ${join(out, "still-90.png")}`);
