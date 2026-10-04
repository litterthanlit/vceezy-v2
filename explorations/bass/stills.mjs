// Render concept stills: node stills.mjs <concepts.mjs> <out.png> [names...]
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const WT = "/home/user/vceezy-v2/.claude/worktrees/agent-afc30dec9e671f452";
const kit = await import(`${WT}/scripts/icons/morph-kit.mjs`);
const require = createRequire(import.meta.url);
const { chromium } = require("/opt/node22/lib/node_modules/playwright");

const [, , modPath, outPng, ...only] = process.argv;
const mod = await import(pathToFileURL(modPath).href + "?" + Date.now());
const logo = kit.logoPaths().map((d) => kit.resampleClosed(kit.flattenPath(d)));
const dd = (pts) => "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z";
const lerp = (a, b, p) => a.map((q, k) => [q[0] + (b[k][0] - q[0]) * p, q[1] + (b[k][1] - q[1]) * p]);

const svg = (paths, w, extra = "") =>
  `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595">${paths.map((d) => `<path d="${d}"/>`).join("")}${extra}</svg>`;

let html = "";
for (const [name, fn] of Object.entries(mod)) {
  if (only.length && !only.includes(name)) continue;
  const pieces = fn();
  const tg = pieces.map((pc, i) => kit.align(logo[i], kit.resampleClosed(pc.outline)));
  const at = (p) => tg.map((t, i) => dd(lerp(logo[i], t, p)));
  const labels = tg
    .map((t, i) => {
      const c = t.reduce((a, q) => [a[0] + q[0] / t.length, a[1] + q[1] / t.length], [0, 0]);
      return `<text x="${c[0]}" y="${c[1]}" font-size="28" fill="red" text-anchor="middle">${["L0", "R0", "L1", "R1", "L2", "R2", "L3", "R3"][i]}</text>`;
    })
    .join("");
  html += `<section><h3>${name}</h3><div class="row">${svg(at(1), 640)}${svg(at(1), 90)}${svg(at(1), 45)}</div>
  <div class="row">${[0.2, 0.4, 0.6, 0.8].map((p) => svg(at(p), 300)).join("")}${svg(at(1), 300, labels)}</div></section>`;
}
writeFileSync(outPng.replace(/\.png$/, ".html"), `<!doctype html><style>body{margin:16px;font:13px monospace;background:#FCFCFC}h3{margin:6px 0}.row{display:flex;gap:10px;align-items:center;margin-bottom:8px}svg{background:#fff;outline:1px solid #0001}path{fill:#1a1a1a}</style>${html}`);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 400 } });
await page.goto("file://" + outPng.replace(/\.png$/, ".html"));
await page.screenshot({ path: outPng, fullPage: true });
await browser.close();
console.log("wrote", outPng);
