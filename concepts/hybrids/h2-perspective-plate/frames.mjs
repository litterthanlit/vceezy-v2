// node frames.mjs mod.mjs out.png p1 p2 ... — large transit frames at given p
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , m, out, ...ps] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const spec = (await import(pathToFileURL(resolve(m)).href + "?t=" + Date.now())).default;
const t = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const cells = ps.map((p) => `<div style="background:#fff;border:1px solid #eee"><div style="font:11px monospace">p=${p}</div><svg width="600" height="266" viewBox="0 0 1341 595">${t.map((tt, i) => `<path fill="#1A1A1A" d="${d(spec.transit(+p, logo[i], tt, i))}"/>`).join("")}</svg></div>`).join("");
writeFileSync(out + ".html", `<!doctype html><body style="margin:0;display:grid;grid-template-columns:repeat(2,1fr);gap:6px;padding:6px;background:#FCFCFC">${cells}</body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=1000", `--screenshot=${resolve(out)}`, `--window-size=1230,${Math.ceil(ps.length / 2) * 290 + 20}`, `file://${resolve(out)}.html`], { stdio: "ignore" });
console.log("ok");
