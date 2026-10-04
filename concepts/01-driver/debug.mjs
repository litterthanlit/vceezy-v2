import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const spec = (await import("./concept.mjs?t=" + Date.now())).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const tgt = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const cols = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#46f0f0", "#f032e6", "#000"];
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const ps = process.argv.slice(2).map(Number);
let body = "";
ps.forEach((p, j) => {
  const fr = tgt.map((t, i) => spec.transit(p, logo[i], t, i));
  body += `<g transform="translate(${j * 610},0) scale(${600 / 1341})"><rect width="1341" height="595" fill="#fff"/>${fr.map((f, i) => `<path fill="${cols[i]}" fill-opacity="0.75" d="${d(f)}"/>`).join("")}</g>`;
});
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ps.length * 610}" height="270">${body}</svg>`)).png().toFile("debug.png");
