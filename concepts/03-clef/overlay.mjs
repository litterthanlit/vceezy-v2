// node overlay.mjs ref.mjs new.mjs out.png — new in black, ref outline in red
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [, , a, b, out] = process.argv;
const A = (await import(pathToFileURL(resolve(a)).href + "?t=" + Date.now())).default.pieces();
const B = (await import(pathToFileURL(resolve(b)).href + "?t=" + Date.now())).default.pieces();
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const f = resolve(out + ".html");
writeFileSync(f, `<body style="margin:0;background:#fff"><svg width="900" height="900" viewBox="400 20 560 560">${B.map((q) => `<path fill="#1A1A1A" d="${d(q.outline)}"/>`).join("")}${A.map((q) => `<path fill="none" stroke="#e00" stroke-width="2" d="${d(q.outline)}"/>`).join("")}</svg></body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(out)}`, "--window-size=900,900", "file://" + f], { stdio: "ignore" });
console.log("ok");
