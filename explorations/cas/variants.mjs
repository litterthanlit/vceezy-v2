// Render several cassette.mjs option sets side by side (target + swirl) at a given cell width.
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const KIT = "/home/user/vceezy-v2/.claude/worktrees/agent-a3fb2a024ecc413bf/scripts/icons/morph-kit.mjs";
const kit = await import(KIT);
const { flattenPath, resampleClosed, align, logoPaths, CY } = kit;
const mod = (await import("/home/user/vceezy-v2/.claude/worktrees/agent-a3fb2a024ecc413bf/scripts/icons/morphs/cassette.mjs?t=" + Date.now())).default;

const [outRel, cellArg, variantsFile] = process.argv.slice(2);
const out = resolve(outRel);
const cellW = Number(cellArg ?? 320);
const variants = (await import(resolve(variantsFile) + "?t=" + Date.now())).default(kit);
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));

function render(pieces, rot) {
  const targets = pieces.map((pc, i) => align(logo[i], resampleClosed(pc.outline)));
  return targets.map((t, i) => {
    const [ox, oy] = pieces[i].origin;
    const a = ((rot?.[i] ?? 0) * Math.PI) / 180;
    const c = Math.cos(a), s = Math.sin(a);
    const pts = t.map(([x, y]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]);
    return `<path fill="#1A1A1A" d="M${pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L")}Z"/>`;
  }).join("");
}
const rots = [null, [0, 0, 35, 35, 75, 75, 125, 125], [0, 0, 160, 160, 200, 200, 250, 250]];
const cellH = Math.round(cellW * (595 / 1341)) + 16;
const W = rots.length * cellW, H = variants.length * cellH;
let body = "";
variants.forEach((v, row) => {
  const pieces = mod(v.opts);
  rots.forEach((rot, col) => {
    body += `<g transform="translate(${col * cellW},${row * cellH})"><rect width="${cellW}" height="${cellH}" fill="#FCFCFC" stroke="#e5e5e5"/>` +
      `<svg width="${cellW}" height="${cellH - 16}" viewBox="0 0 1341 595">${render(pieces, rot)}</svg>` +
      `<text x="4" y="${cellH - 4}" font-family="monospace" font-size="10" fill="#999">${v.label}</text></g>`;
  });
});
const html = out.replace(/\.png$/, ".html");
writeFileSync(html, `<!doctype html><style>html,body{margin:0;background:#FCFCFC}</style><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`);
const req = createRequire(import.meta.url);
const { chromium } = req(execFileSync("npm", ["root", "-g"]).toString().trim() + "/playwright");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.DPR ?? 1) });
await page.goto(`file://${html}`);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log("wrote", out);
