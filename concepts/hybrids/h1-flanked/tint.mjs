// node tint.mjs mod out.png p1,p2,... — tinted transit frames, each piece its own colour
import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
import { LOGO, engine } from "./lib.mjs";
const [, , mp, out, ps] = process.argv;
const spec = (await import(pathToFileURL(resolve(mp)).href)).default;
const tgt = engine(spec.pieces());
const tint = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#00a0a0", "#f032e6", "#9a6324"];
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const P = ps.split(",").map(Number); const W = 400, H = Math.round(W * 595 / 1341);
const body = P.map((p, j) => `<g transform="translate(${j * (W + 6)},0) scale(${W / 1341})"><rect width="1341" height="595" fill="#fff"/>${tgt.map((t, i) => `<path fill="${tint[i]}" fill-opacity=".6" d="${d(spec.transit(p, LOGO[i], t, i))}"/>`).join("")}</g><text x="${j * (W + 6) + 4}" y="${H + 14}" font-size="12" font-family="monospace">p=${p}</text>`).join("");
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${P.length * (W + 6)}" height="${H + 20}"><rect width="100%" height="100%" fill="#ddd"/>${body}</svg>`)).png().toFile(out);
