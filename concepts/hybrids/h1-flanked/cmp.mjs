// node cmp.mjs out.png mod1.mjs[:label] mod2.mjs ... → for each: 360px still, true 90px (and x4 nearest zoom), dark 90px
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , out, ...mods] = process.argv;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";
const svgOf = (pieces, w, fg, bg) => {
  const h = Math.round((w * 595) / 1341);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1341 595"><rect width="1341" height="595" fill="${bg}"/>${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}</svg>`);
};
const rows = [];
for (const m of mods) {
  const [path, label = path.split("/").pop()] = m.split(":");
  const M = (await import(pathToFileURL(resolve(path)).href + `?t=${Date.now()}`)).default;
  const spec = typeof M === "function" ? { pieces: M } : M;
  const set = [{ label, pts: spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline))) }];
  if (process.env.POSES && spec.poses) for (const ps of spec.poses()) set.push({ label: label + " " + ps.label, pts: ps.pieces.map((p, i) => align(logo[i], resampleClosed(p.outline))) });
  for (const s of set) {
    const big = await sharp(svgOf(s.pts, 360, "#1A1A1A", "#FFFFFF")).png().toBuffer();
    const s90 = await sharp(svgOf(s.pts, 90, "#1A1A1A", "#FCFCFC")).png().toBuffer();
    const z90 = await sharp(s90).resize({ width: 360, kernel: "nearest" }).png().toBuffer();
    const d90 = await sharp(svgOf(s.pts, 90, "#85FF89", "#050a05")).png().toBuffer();
    rows.push({ label: s.label, big, s90, z90, d90 });
  }
}
const W = 360 + 10 + 360 + 10 + 110 + 10;
const H = 162;
const comps = [];
rows.forEach((r, j) => {
  const y = j * (H + 8);
  comps.push({ input: r.big, left: 0, top: y });
  comps.push({ input: r.z90, left: 370, top: y });
  comps.push({ input: r.s90, left: 740, top: y + 10 });
  comps.push({ input: r.d90, left: 740, top: y + 60 });
  comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="16"><text x="4" y="12" font-family="monospace" font-size="12" fill="#666">${r.label}</text></svg>`), left: 0, top: y + H - 16 });
});
await sharp({ create: { width: W, height: rows.length * (H + 8), channels: 3, background: "#E8E8E8" } }).composite(comps).png().toFile(out);
console.log(out);
