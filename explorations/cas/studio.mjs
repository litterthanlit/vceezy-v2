/**
 * Shape studio: render logo/target lerps to a PNG grid.
 *   node studio.mjs <shape-module.mjs> <out.png> <framesJSON> [cols] [cellWidth]
 * framesJSON: [{ label, p: [8 numbers] | number, rot?: [8 deg] }]
 */
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
const KIT = "/home/user/vceezy-v2/.claude/worktrees/agent-a3fb2a024ecc413bf/scripts/icons/morph-kit.mjs";
const { flattenPath, resampleClosed, align, logoPaths } = await import(KIT);

const [modPathRel, outPngRel, framesJson, colsArg, cellArg] = process.argv.slice(2);
const modPath = (await import("node:path")).resolve(modPathRel);
const outPng = (await import("node:path")).resolve(outPngRel);
const build = (await import(pathToFileURL(modPath).href + "?t=" + Date.now())).default;
const frames = JSON.parse(framesJson);
const cols = Number(colsArg ?? 4);
const cellW = Number(cellArg ?? 320);

const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const pieces = build();
const targets = pieces.map((pc, i) => align(logo[i], resampleClosed(pc.outline)));

function shape(fr) {
  const ps = Array.isArray(fr.p) ? fr.p : new Array(8).fill(fr.p);
  return targets.map((t, i) => {
    const p = ps[i];
    const [ox, oy] = pieces[i].origin;
    const a = (((fr.rot?.[i] ?? 0) * Math.PI) / 180);
    const c = Math.cos(a), s = Math.sin(a);
    return t.map(([x, y], k) => {
      const rx = ox + (x - ox) * c - (y - oy) * s;
      const ry = oy + (x - ox) * s + (y - oy) * c;
      const [lx, ly] = logo[i][k];
      let qx = lx + (rx - lx) * p;
      const qy = ly + (ry - ly) * p;
      if (i >= 2 && fr.squash) qx = 667 + (qx - 667) * (1 - fr.squash);
      return [qx, qy];
    });
  });
}

const cellH = Math.round(cellW * (595 / 1341)) + 18;
const rows = Math.ceil(frames.length / cols);
const W = cols * cellW, H = rows * cellH;
let body = "";
frames.forEach((fr, n) => {
  const x = (n % cols) * cellW, y = Math.floor(n / cols) * cellH;
  const paths = shape(fr).map((pts, i) => `<path fill="${fr.color?.[i] ?? "#1A1A1A"}" d="M${pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L")}Z"/>`).join("");
  body += `<g transform="translate(${x},${y})"><rect width="${cellW}" height="${cellH}" fill="#FCFCFC" stroke="#ddd"/>` +
    `<svg x="0" y="0" width="${cellW}" height="${cellH - 18}" viewBox="0 0 1341 595">${paths}</svg>` +
    `<text x="6" y="${cellH - 5}" font-family="monospace" font-size="11" fill="#888">${fr.label ?? n}</text></g>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`;
const htmlPath = outPng.replace(/\.png$/, ".html");
writeFileSync(htmlPath, `<!doctype html><style>html,body{margin:0;background:#FCFCFC}</style>${svg}`);
const { createRequire } = await import("node:module");
const req = createRequire(import.meta.url);
const { chromium } = req(execFileSync("npm", ["root", "-g"]).toString().trim() + "/playwright");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto(`file://${htmlPath}`);
await page.screenshot({ path: outPng, fullPage: true });
await browser.close();
console.log("wrote", outPng);
