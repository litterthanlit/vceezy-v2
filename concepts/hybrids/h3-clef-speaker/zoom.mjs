// zoom into a logo-space window of a pose: node zoom.mjs mod out x0 y0 x1 y1 [poseIndex|-1 for held]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , m, out, x0, y0, x1, y1, pi = "-1"] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const mod = (await import(pathToFileURL(process.cwd() + "/" + m).href + "?t=" + Date.now())).default;
const src = +pi < 0 ? mod.pieces() : mod.poses()[+pi].pieces;
const ps = src.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const w = x1 - x0, h = y1 - y0, W = 900, H = Math.round((W * h) / w);
writeFileSync(out + ".html", `<!doctype html><body style="margin:0"><svg width="${W}" height="${H}" viewBox="${x0} ${y0} ${w} ${h}" style="background:#fff">${ps.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}${ps.map((p) => `<path fill="none" stroke="#f33" stroke-width="${w / 900}" d="${d(p)}"/>`).join("")}</svg>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=${W},${H}`, `file://${process.cwd()}/${out}.html`], { stdio: "ignore" });
