// node strip.mjs <concept.mjs> <out.png> [n=12] — dense transit strip (2 rows) via sharp/librsvg
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , cp, out, nArg] = process.argv;
const n = +(nArg || 12);
const mod = (await import(pathToFileURL(resolve(cp)).href + `?t=${Date.now()}`)).default;
const spec = typeof mod === "function" ? { pieces: mod } : mod;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const tgt = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const lerp = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const W = 300, H = Math.round((W * 595) / 1341);
const cols = Math.ceil(n / 2);
let body = "";
for (let j = 0; j < n; j++) {
  const p = j / (n - 1);
  const fr = tgt.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : lerp(logo[i], t, p)));
  const x = (j % cols) * (W + 10), y = Math.floor(j / cols) * (H + 30);
  body += `<g transform="translate(${x},${y}) scale(${W / 1341})"><rect width="1341" height="595" fill="#fff"/>${fr.map((f) => `<path fill="#1A1A1A" d="${d(f)}"/>`).join("")}</g><text x="${x + 6}" y="${y + H + 18}" font-family="monospace" font-size="13" fill="#666">p=${p.toFixed(2)}</text>`;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * (W + 10)}" height="${2 * (H + 30)}"><rect width="100%" height="100%" fill="#F4F4F4"/>${body}</svg>`;
await sharp(Buffer.from(svg)).png().toFile(out);
console.log(out);
