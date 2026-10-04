// overlay: classic clef (grey) vs a variant (black), both in logo space, to compare proportions
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const [, , a, out] = process.argv;
const ref = (await import("./src/clef.mjs")).default.pieces();
const v = (await import("./" + a + "?t=" + Date.now())).default.pieces();
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = `<svg width="1000" height="444" viewBox="0 0 1341 595" style="background:#fff">${ref.map((p) => `<path fill="#f55" fill-opacity=".35" d="${d(p.outline)}"/>`).join("")}${v.map((p) => `<path fill="#1A1A1A" fill-opacity=".75" d="${d(p.outline)}"/>`).join("")}</svg>`;
writeFileSync(out + ".html", `<!doctype html><body style="margin:0">${svg}`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=1000,444`, `file://${process.cwd()}/${out}.html`], { stdio: "ignore" });
