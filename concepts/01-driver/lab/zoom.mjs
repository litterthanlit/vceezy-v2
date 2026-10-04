// node zoom.mjs out.png module?json x0 y0 w  — renders engine-built pieces cropped to a logo-space window, 800px wide
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , out, spec, x0, y0, w, dots] = process.argv;
const [path, json] = spec.split("?");
const mod = await import(pathToFileURL(resolve(path)).href + `?t=${Date.now()}`);
const s = json ? mod.make(JSON.parse(json)) : mod.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const tgt = s.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const W = 800;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="${x0} ${y0} ${w} ${w}"><rect x="${x0}" y="${y0}" width="${w}" height="${w}" fill="#fff"/>${tgt.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}${dots ? tgt.map((p, i) => p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${w / 400}" fill="${["red", "blue", "green", "orange", "purple", "teal", "magenta", "brown"][i]}"/>`).join("")).join("") : ""}</svg>`;
await sharp(Buffer.from(svg)).png().toFile(out);
console.log(out);
