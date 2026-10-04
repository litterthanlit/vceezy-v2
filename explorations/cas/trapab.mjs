// A/B: shell with/without trapezoid; poses: logo-arcs bloom, aligned reels, swirl.
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const KIT = "/home/user/vceezy-v2/.claude/worktrees/agent-a3fb2a024ecc413bf/scripts/icons/morph-kit.mjs";
const { flattenPath, resampleClosed, align, logoPaths, CX, CY } = await import(KIT);
const mod = (await import("/home/user/vceezy-v2/.claude/worktrees/agent-a3fb2a024ecc413bf/scripts/icons/morphs/cassette.mjs?t=" + Date.now())).default;
const [outRel, cellArg, dprArg] = process.argv.slice(2);
const out = resolve(outRel);
const cellW = Number(cellArg ?? 320);
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const BLOOM = [1, 1, 0.78, 0.78, 0.62, 0.62, 0.46, 0.46];
const variants = [
  { label: "trap", opts: {} },
  { label: "no trap", opts: { trap: null, hubY: CY } },
  { label: "no trap, hub up", opts: { trap: null, hubY: CY - 8 } },
];
const poses = [
  { label: "bloom", p: BLOOM, rot: null },
  { label: "reels", p: new Array(8).fill(1), rot: null },
  { label: "swirl", p: new Array(8).fill(1), rot: [0, 0, 70, 70, 140, 140, 250, 250] },
];
function render(pieces, pose) {
  const targets = pieces.map((pc, i) => align(logo[i], resampleClosed(pc.outline)));
  return targets.map((t, i) => {
    const [ox, oy] = pieces[i].origin;
    const a = ((pose.rot?.[i] ?? 0) * Math.PI) / 180;
    const c = Math.cos(a), s = Math.sin(a);
    const p = pose.p[i];
    const pts = t.map(([x, y], k) => {
      const qx = logo[i][k][0] + (x - logo[i][k][0]) * p - ox;
      const qy = logo[i][k][1] + (y - logo[i][k][1]) * p - oy;
      return [ox + qx * c - qy * s, oy + qx * s + qy * c];
    });
    return `<path fill="#1A1A1A" d="M${pts.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L")}Z"/>`;
  }).join("");
}
const cellH = Math.round(cellW * (595 / 1341)) + 14;
const W = poses.length * cellW, H = variants.length * cellH;
let body = "";
variants.forEach((v, row) => {
  // degenerate trap → drop the duplicate corner points by passing a real no-trap path
  const pieces = mod(v.opts);
  poses.forEach((pose, col) => {
    body += `<g transform="translate(${col * cellW},${row * cellH})"><rect width="${cellW}" height="${cellH}" fill="#FCFCFC" stroke="#e5e5e5"/>` +
      `<svg width="${cellW}" height="${cellH - 14}" viewBox="0 0 1341 595">${render(pieces, pose)}</svg>` +
      `<text x="3" y="${cellH - 3}" font-family="monospace" font-size="9" fill="#999">${v.label} · ${pose.label}</text></g>`;
  });
});
const html = out.replace(/\.png$/, ".html");
writeFileSync(html, `<!doctype html><style>html,body{margin:0;background:#FCFCFC}</style><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`);
const req = createRequire(import.meta.url);
const { chromium } = req(execFileSync("npm", ["root", "-g"]).toString().trim() + "/playwright");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Number(dprArg ?? 1) });
await page.goto(`file://${html}`);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log("wrote", out);
