// node motion.mjs <module> <outDir>  → dense.png (16-frame transit, viewBox outlined), chain.png (parametric pose chain via live()),
// strips90.png (poses + transit at 90px), context.png (waveform → bass → cassette, 90px + 200px)
import { pathToFileURL } from "node:url";
import { resolve, join } from "node:path";
import { mkdirSync } from "node:fs";
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , mp, outArg] = process.argv;
const out = resolve(outArg); mkdirSync(out, { recursive: true });
const M = await import(pathToFileURL(resolve(mp)).href + `?t=${Date.now()}`);
const spec = M.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const build = (pieces) => pieces.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const restPieces = spec.pieces();
const tgt = build(restPieces);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const g = (pieces, x, y, w, fg = "#1A1A1A", box = false) => `<g transform="translate(${x},${y}) scale(${w / 1341})">${box ? `<rect width="1341" height="595" fill="none" stroke="#e33" stroke-width="3" stroke-dasharray="12 10"/>` : ""}${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</g>`;
const save = (name, w, h, body) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#F6F6F6"/>${body}</svg>`)).png().toFile(join(out, name));
const lab = (x, y, t) => `<text x="${x}" y="${y}" font-family="monospace" font-size="12" fill="#666">${t}</text>`;
const frameAt = (p) => tgt.map((t, i) => spec.transit(p, logo[i], t, i));
// dense
{
  const W = 300, H = Math.round((W * 595) / 1341); let body = "";
  for (let j = 0; j < 16; j++) { const p = j / 15; const x = (j % 4) * (W + 10) + 10, y = Math.floor(j / 4) * (H + 60) + 30;
    body += `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#fff"/>` + g(frameAt(p), x, y, W, "#1A1A1A", true) + lab(x + 4, y + H + 16, `p=${p.toFixed(3)}`); }
  await save("dense.png", 4 * (W + 10) + 10, 4 * (H + 60) + 30, body);
}
// parametric chain: rest → yank → KICK → rebound → rest, 4 steps each
if (M.live && M.POSES) {
  const roles = restPieces.map((p) => p.meta.role);
  const P = M.POSES.map(([, k]) => ({ ...M.POSE_KEYS, ...k }));
  const lerpK = (a, b, t) => Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * t]));
  const cells = [];
  const chain = [...P, P[0]];
  const names = [...M.POSES.map(([n]) => n), "rest"];
  for (let s = 0; s < chain.length - 1; s++) for (const t of [0, 0.33, 0.67]) cells.push({ k: lerpK(chain[s], chain[s + 1], t), label: t ? `${names[s]}→${names[s + 1]} ${t}` : names[s] });
  const W = 230, H = Math.round((W * 595) / 1341); let body = "";
  cells.forEach((c, j) => { const pts = tgt.map((pp, i) => pp.map(([x, y]) => M.live(spec.opts, c.k, roles[i], x, y)));
    const x = (j % 6) * (W + 8) + 8, y = Math.floor(j / 6) * (H + 34) + 8;
    body += `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#fff"/>` + g(pts, x, y, W) + lab(x + 4, y + H + 14, c.label); });
  await save("chain.png", 6 * (W + 8) + 8, Math.ceil(cells.length / 6) * (H + 34) + 8, body);
  // 90px strips
  let b2 = "";
  M.POSES.forEach(([n, k], j) => { const kk = { ...M.POSE_KEYS, ...k }; const pts = tgt.map((pp, i) => pp.map(([x, y]) => M.live(spec.opts, kk, roles[i], x, y))); b2 += g(pts, 14 + j * 120, 14, 90) + lab(14 + j * 120 + 20, 70, n); });
  [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].forEach((p, j) => { b2 += g(frameAt(p), 14 + j * 100, 96, 90, "#1A1A1A") + lab(14 + j * 100 + 30, 150, p); });
  await save("strips90.png", 1020, 160, b2);
}
// context: waveform → bass → cassette
{
  const mods = ["waveform", "cassette"]; const tg = {};
  for (const m of mods) tg[m] = build((await import(`/home/user/vceezy-v2/scripts/icons/morphs/${m}.mjs`)).default());
  let body = ""; const seq = [["logo", logo], ["waveform", tg.waveform], ["bass", tgt], ["cassette", tg.cassette]];
  seq.forEach(([n, pts], j) => { body += g(pts, 20 + j * 120, 20, 90) + g(pts, 20 + j * 290, 110, 260) + lab(20 + j * 290, 250, n); });
  await save("context.png", 1200, 270, body);
}
console.log("ok", out);
