// node compare.mjs out.png dirA dirB ... — still (cropped to ink area) + 90px strip + dark, side by side
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
const [, , out, ...dirs] = process.argv;
const W = 420;
const tiles = [];
let x = 0;
for (const d of dirs) {
  const s = await sharp(`${d}/still.png`).extract({ left: 160, top: 20, width: 440, height: 330 }).resize(W).toBuffer();
  const n = await sharp(`${d}/still-90.png`).extract({ left: 0, top: 0, width: 420, height: 80 }).toBuffer();
  const dk = await sharp(`${d}/dark.png`).resize(W).toBuffer();
  const label = Buffer.from(`<svg width="${W}" height="24"><text x="8" y="16" font-family="monospace" font-size="13" fill="#555">${d}</text></svg>`);
  tiles.push({ input: label, left: x, top: 0 }, { input: s, left: x, top: 24 }, { input: n, left: x, top: 24 + 315 + 6 }, { input: dk, left: x, top: 24 + 315 + 92 });
  x += W + 12;
}
await sharp({ create: { width: x, height: 24 + 315 + 92 + 210 + 6, channels: 3, background: "#FCFCFC" } }).composite(tiles).png().toFile(out);
console.log(out);
