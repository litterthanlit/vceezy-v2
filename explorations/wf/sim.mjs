// Offline sim of the waveform behaviour's meter: renders skyline strips (one cell per 1/30 s).
// node sim.mjs <worktree> <out.png> [seconds=4.5] [leaveAt=never]
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const esbuild = require("/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/tools/node_modules/esbuild");
const [root, outPng, secArg, leaveArg] = process.argv.slice(2);
const dir = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/wf/simbuild";
mkdirSync(dir, { recursive: true });
await esbuild.build({ entryPoints: [`${root}/src/components/icons/morphs/waveform.ts`], bundle: true, format: "esm", outfile: `${dir}/wf.mjs`, logLevel: "error" });
const { waveform: b } = await import(pathToFileURL(`${dir}/wf.mjs`).href + "?" + Date.now());
const secs = Number(secArg ?? 4.5);
const leaveAt = leaveArg ? Number(leaveArg) : Infinity;
const s = b.init();
const SLOT = [0, 7, 1, 6, 2, 5, 3, 4];
const fps = 120;
const cells = [];
let left = false;
let releasedAt = null;
for (let f = 0; f <= secs * fps; f++) {
  const t = f / fps;
  if (!left && t >= leaveAt) {
    left = true;
    b.beforeLeave(s).then(() => (releasedAt = s.t));
  }
  b.frame(s, t, f ? 1 / fps : 0);
  await null;
  if (f % 4 === 0) {
    const bars = [];
    for (let i = 0; i < 8; i++) {
      b.piece(s, { i, p: 1, amt: 1, t, leaving: false, piece: { origin: [148 + SLOT[i] * 149, 281.5], pts: [] } });
      bars[SLOT[i]] = [s.sy, s.sx];
    }
    cells.push({ t, bars });
  }
}
const cw = 62, ch = 58, perRow = 30;
const rows = Math.ceil(cells.length / perRow);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${perRow * cw}" height="${rows * (ch + 10)}" style="background:#fcfcfc">`;
cells.forEach((c, n) => {
  const x0 = (n % perRow) * cw, y0 = Math.floor(n / perRow) * (ch + 10);
  const beatPhase = ((c.t - 0.4) / 0.5) % 1;
  if (c.t >= 0.4 && (beatPhase < 0.066)) svg += `<rect x="${x0}" y="${y0}" width="${cw - 2}" height="${ch}" fill="#fde6e6"/>`;
  else svg += `<rect x="${x0}" y="${y0}" width="${cw - 2}" height="${ch}" fill="#f2f2f2"/>`;
  c.bars.forEach(([sy, sx], k) => {
    const hh = sy * 52 / 2;
    const w = 3.6 * sx;
    svg += `<rect x="${x0 + 6 + k * 7 - w / 2 + 1.8}" y="${y0 + ch / 2 - hh}" width="${w}" height="${hh * 2}" rx="${w / 2}" fill="#1a1a1a"/>`;
  });
  if (n % 3 === 0) svg += `<text x="${x0 + 1}" y="${y0 + ch + 8}" font-size="7" fill="#999" font-family="monospace">${c.t.toFixed(2)}</text>`;
});
svg += `</svg>`;
writeFileSync(`${dir}/sim.svg`, svg);
writeFileSync(`${dir}/sim.html`, `<!doctype html><body style="margin:0;overflow:hidden">${svg}</body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", `--screenshot=${outPng}`, `--window-size=${perRow * cw},${rows * (ch + 10) + 100}`, `file://${dir}/sim.html`], { stdio: "ignore" });
const g = cells.filter((c) => c.t > 1.1 && c.t < 3.4);
const stats = [0,1,2,3,4,5,6,7].map((k) => { const v = g.map((c) => c.bars[k][0]); return `${(Math.min(...v)).toFixed(2)}/${(v.reduce((a,b)=>a+b)/v.length).toFixed(2)}/${Math.max(...v).toFixed(2)} lo${(v.filter(x=>x<0.25).length/v.length*100).toFixed(0)}% hi${(v.filter(x=>x>0.8).length/v.length*100).toFixed(0)}%`; });
console.log(stats.join('\n'));
console.log(`cells ${cells.length} released ${releasedAt} → ${outPng}`);
