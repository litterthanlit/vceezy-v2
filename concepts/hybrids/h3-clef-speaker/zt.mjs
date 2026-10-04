// zoom on a transit frame, coloured pieces with outlines
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , m, out, p, x0, y0, x1, y1] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const mod = (await import(pathToFileURL(process.cwd() + "/" + m).href + "?t=" + Date.now())).default;
const target = mod.pieces().map((q, i) => align(logo[i], resampleClosed(q.outline)));
const ps = target.map((t, i) => mod.transit(+p, logo[i], t, i));
const C = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#42d4f4", "#f032e6", "#9A6324"];
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const w = x1 - x0, h = y1 - y0, W = 1000, H = Math.round((W * h) / w);
writeFileSync(out + ".html", `<!doctype html><body style="margin:0"><svg width="${W}" height="${H}" viewBox="${x0} ${y0} ${w} ${h}" style="background:#fff">${ps.map((q, i) => `<path fill="${C[i]}" fill-opacity=".55" stroke="${C[i]}" stroke-width="${w / 800}" d="${d(q)}"/>`).join("")}</svg>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=${W},${H}`, `file://${process.cwd()}/${out}.html`], { stdio: "ignore" });
