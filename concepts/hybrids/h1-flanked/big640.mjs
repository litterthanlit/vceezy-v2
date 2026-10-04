// node big640.mjs out.png mod... → each held shape at true 640px (engine resample), stacked
import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
import { engine } from "./lib.mjs";
const [, , out, ...mods] = process.argv;
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const H = 290; const rows = [];
for (const m of mods) { const M0 = (await import(pathToFileURL(resolve(m)).href)).default; const M = typeof M0 === "function" ? { pieces: M0 } : M0; const pts = engine(M.pieces());
  rows.push(`<svg x="0" y="${rows.length * H}" width="640" height="${H}" viewBox="0 0 1341 608"><rect width="1341" height="608" fill="#fff"/>${pts.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}<text x="10" y="590" font-size="22" font-family="monospace" fill="#888">${m}</text></svg>`); }
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="${rows.length * H}">${rows.join("")}</svg>`)).png().toFile(out);
