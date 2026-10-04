// node frames.mjs <module> out.png p1,p2,... [w]  → big frames side by side
import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , mp, out, ps, wArg] = process.argv;
const M = await import(pathToFileURL(resolve(mp)).href + `?t=${Date.now()}`);
const spec = M.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const tgt = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const W = +(wArg || 400), H = Math.round((W * 595) / 1341);
const P = ps.split(",").map(Number);
const body = P.map((p, j) => `<g transform="translate(${j * (W + 8)},0) scale(${W / 1341})"><rect width="1341" height="595" fill="#fff"/>${tgt.map((t, i) => `<path fill="#1A1A1A" d="${d(spec.transit(p, logo[i], t, i))}"/>`).join("")}</g><text x="${j * (W + 8) + 6}" y="${H + 16}" font-family="monospace" font-size="12" fill="#666">p=${p}</text>`).join("");
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${P.length * (W + 8)}" height="${H + 24}"><rect width="100%" height="100%" fill="#EEE"/>${body}</svg>`)).png().toFile(out);
console.log(out);
