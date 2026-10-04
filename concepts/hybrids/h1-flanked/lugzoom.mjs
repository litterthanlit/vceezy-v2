// node lugzoom.mjs out.png  — zoom on the upper-right lug for several frame settings (after 128-pt engine resample)
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
import { make, LOOK } from "./c4.mjs";
import { engine } from "./lib.mjs";
const sets = [
  ["cur over14 rho28 f30", {}],
  ["over6", { over: 6 }],
  ["over6 R210 rho34 f36", { over: 6, lugR: 210, lugRho: 34, fillet: 36 }],
  ["over6 R204 rho40 f44", { over: 6, lugR: 204, lugRho: 40, fillet: 44 }],
  ["over6 R214 rho30 f24", { over: 6, lugR: 214, lugRho: 30, fillet: 24 }],
];
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const W = 300;
const cells = [];
for (const [label, f] of sets) {
  const spec = make({ ...LOOK, frame: { ...LOOK.frame, ...f } });
  const pts = engine(spec.pieces());
  // view box around upper-right lug (45deg -> screen lower-right; 315 -> upper-right)
  const vb = `${667 + 60} ${281.5 - 290} 230 230`;
  cells.push(`<svg x="${cells.length * (W + 10)}" y="0" width="${W}" height="${W}" viewBox="${vb}"><rect x="0" y="-100" width="2000" height="2000" fill="#fff"/>${pts.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}</svg><text x="${cells.length * (W + 10) + 4}" y="${W + 14}" font-family="monospace" font-size="11">${label}</text>`);
}
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${sets.length * (W + 10)}" height="${W + 20}"><rect width="100%" height="100%" fill="#eee"/>${cells.join("")}</svg>`)).png().toFile(process.argv[2]);
