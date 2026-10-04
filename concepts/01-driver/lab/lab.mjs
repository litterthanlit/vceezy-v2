// node lab.mjs out.png 'label=modulePath?json' ...  — still 560px, 90px next to logo+cassette, dark; one column per variant
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const { resampleClosed, align, flattenPath, logoPaths } = await import(KIT);
const cassette = (await import("/home/user/vceezy-v2/scripts/icons/morphs/cassette.mjs")).default;
const [, , out, ...specs] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const build = (pieces) => pieces.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const cas = build(cassette());
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const g = (pieces, x, y, w, fg = "#1A1A1A") => `<g transform="translate(${x},${y}) scale(${w / 1341})">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</g>`;
const W = 560, H = Math.round((W * 595) / 1341);
let body = "", x = 0;
for (const s of specs) {
  const [label, rest] = s.split("=");
  const [path, json] = rest.split("?");
  const mod = await import(pathToFileURL(resolve(path)).href + `?t=${Date.now()}`);
  const spec = json ? mod.make(JSON.parse(json)) : mod.default;
  const tgt = build(spec.pieces());
  body += `<text x="${x + 8}" y="18" font-family="monospace" font-size="13" fill="#555">${label}</text>`;
  body += `<rect x="${x}" y="26" width="${W}" height="${H}" fill="#fff"/>` + g(tgt, x, 26, W);
  const y2 = 26 + H + 8;
  body += `<rect x="${x}" y="${y2}" width="${W}" height="70" fill="#FCFCFC" stroke="#0001"/>` + g(tgt, x + 14, y2 + 15, 90) + g(logo, x + 120, y2 + 15, 90) + g(cas, x + 226, y2 + 15, 90) + g(tgt, x + 332, y2 + 22, 60) + g(logo, x + 410, y2 + 22, 60);
  const y3 = y2 + 78;
  body += `<rect x="${x}" y="${y3}" width="${W}" height="${Math.round(H * 0.6) + 20}" fill="#050a05"/>` + g(tgt, x + W * 0.2, y3 + 10, W * 0.6, "#85FF89");
  x += W + 12;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="${26 + H + 8 + 78 + Math.round(H * 0.6) + 20}"><rect width="100%" height="100%" fill="#F4F4F4"/>${body}</svg>`;
await sharp(Buffer.from(svg)).png().toFile(out);
console.log(out);
