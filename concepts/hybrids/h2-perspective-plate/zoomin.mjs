// node zoomin.mjs mod.mjs out.png x0 y0 w h [scale] — engine-resampled render of a logo-space window, plus sample dots
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , m, out, x0, y0, w, h, sc = "8"] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const spec = (await import(pathToFileURL(resolve(m)).href + "?t=" + Date.now())).default;
const t = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const W = +w * +sc, H = +h * +sc;
const html = `<!doctype html><body style="margin:0;background:#FCFCFC"><svg width="${W}" height="${H}" viewBox="${x0} ${y0} ${w} ${h}">${t.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}${t.map((p) => p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${0.6}" fill="#e33"/>`).join("")).join("")}</svg></body>`;
writeFileSync(out + ".html", html);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=1000", `--screenshot=${resolve(out)}`, `--window-size=${W},${H}`, `file://${resolve(out)}.html`], { stdio: "ignore" });
console.log("ok");
