import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const mod = await import(pathToFileURL(resolve(process.argv[2])).href);
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = mod.default.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
target.forEach((t, i) => mod.default.transit(0.5, logo[i], t, i));
const H = mod.HOLLOW;
for (const [i, pl] of mod.PLANS) {
  const pol = (q) => [((Math.atan2(q[1] - H[1], q[0] - H[0]) * 180) / Math.PI).toFixed(0), (Math.hypot(q[0] - H[0], q[1] - H[1]) / mod.K).toFixed(2)];
  console.log(i, pl.role.padEnd(8), "srcM", pl.src.M.map((v) => v.toFixed(0)).join(","), "H", ((pl.src.H * 180) / Math.PI).toFixed(0), "Lam", pl.src.Lam.toFixed(0), "| dstM", pl.dst.M.map((v) => v.toFixed(0)).join(","), "H", ((pl.dst.H * 180) / Math.PI).toFixed(0), "Lam", pl.dst.Lam.toFixed(0), "| polar src", pol(pl.src.M).join("/"), "dst", pol(pl.dst.M).join("/"), "dH", ((pl.dH * 180) / Math.PI).toFixed(0));
}
