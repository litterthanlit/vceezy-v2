import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const mod = await import(pathToFileURL(resolve(process.argv[2])).href + "?t=" + Date.now());
const spec = mod.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const worst = {};
for (let s = 0; s <= 400; s++) { const p = s / 400; target.forEach((t, i) => { const P = spec.transit(p, logo[i], t, i); for (const [x, y] of P) { const r = mod.ROLE[i]; const w = worst[r] ?? (worst[r] = { y0: [1e9], y1: [-1e9], x0: [1e9], x1: [-1e9] }); if (y < w.y0[0]) w.y0 = [y, p]; if (y > w.y1[0]) w.y1 = [y, p]; if (x < w.x0[0]) w.x0 = [x, p]; if (x > w.x1[0]) w.x1 = [x, p]; } }); }
for (const [r, w] of Object.entries(worst)) console.log(r.padEnd(8), "ymin", w.y0[0].toFixed(0), "@", w.y0[1].toFixed(3), "ymax", w.y1[0].toFixed(0), "@", w.y1[1].toFixed(3), "x", w.x0[0].toFixed(0), w.x1[0].toFixed(0));
