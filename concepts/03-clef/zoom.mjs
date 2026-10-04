// node zoom.mjs concept.mjs out.png — rest pose, big, cropped to the clef (renderer-identical resampling)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , c, out] = process.argv;
const spec = (await import(pathToFileURL(resolve(c)).href + "?t=" + Date.now())).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const pcs = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const f = resolve(out + ".html");
writeFileSync(f, `<body style="margin:0;background:#FCFCFC"><svg width="1100" height="1100" viewBox="400 20 560 560">${pcs.map((q) => `<path fill="#1A1A1A" d="${d(q)}"/>`).join("")}</svg></body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(out)}`, "--window-size=1100,1100", "file://" + f], { stdio: "ignore" });
console.log("ok");
