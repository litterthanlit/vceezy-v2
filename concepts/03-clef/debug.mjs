// Debug view: each piece as a translucent colour + outline, big. node debug.mjs concept.mjs out.png [poseIndex]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , c, out, pose] = process.argv;
const mod = (await import(pathToFileURL(resolve(c)).href + "?t=" + Date.now())).default;
const pieces = pose === undefined ? mod.pieces() : mod.poses()[+pose].pieces;
const cols = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#46f0f0", "#f032e6", "#bcf60c"];
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const solid = pieces.map((p) => `<path fill="#1A1A1A" d="${d(resampleClosed(p.outline))}"/>`).join("");
const dbg = pieces.map((p, i) => `<path fill="${cols[i]}" fill-opacity=".35" stroke="${cols[i]}" stroke-width="1.5" d="${d(resampleClosed(p.outline))}"/>`).join("");
const html = `<body style="margin:0;background:#fff;display:flex"><svg width="1000" height="444" viewBox="0 0 1341 595">${solid}</svg><svg width="1000" height="444" viewBox="0 0 1341 595">${dbg}</svg></body>`;
const f = resolve(out + ".html");
writeFileSync(f, html);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(out)}`, "--window-size=2000,560", "file://" + f], { stdio: "ignore" });
console.log("ok", out);
