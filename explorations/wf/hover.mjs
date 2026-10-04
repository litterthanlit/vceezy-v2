#!/usr/bin/env node
/**
 * Deterministic stepper: renders the real <VceezyLogo /> with a fake clock and
 * screenshots at exact times. Usage:
 *   node step.mjs --root . --out dir --seq waveform --from 1000 --to 3000 --step 33 [--width 640] [--cols 8] [--no-build] [--theme dark]
 * Times are ms of fake clock since the page loaded (the morph begins ~1100ms in, after the loop lead-in).
 */
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync, existsSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const esbuild = require("/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/tools/node_modules/esbuild");
const globalRoot = execFileSync("npm", ["root", "-g"]).toString().trim();
const { chromium } = require(join(globalRoot, "playwright"));

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? def : args[i + 1];
};
const flag = (name) => args.includes(`--${name}`);

const root = resolve(opt("root", process.cwd()));
const out = resolve(opt("out"));
const seq = opt("seq", "waveform").split(",");
const from = Number(opt("from", 1000));
const to = Number(opt("to", 3000));
const step = Number(opt("step", 33));
const width = Number(opt("width", 640));
const cols = Number(opt("cols", 8));
const theme = opt("theme", "light");
const events = opt("events", "in@0").split(",").map((e) => { const [k, at] = e.split("@"); return { k, at: Number(at) }; });

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "frames"), { recursive: true });
mkdirSync(join(out, "site"), { recursive: true });
if (!flag("no-build")) execFileSync("node", ["scripts/icons/build-icons.mjs"], { cwd: root, stdio: "ignore" });

const entry = join(out, "entry.tsx");
writeFileSync(
  entry,
  `import { createRoot } from "react-dom/client";
import VceezyLogo from "@/components/layout/VceezyLogo";
createRoot(document.getElementById("app")!).render(
  <VceezyLogo morph="hover" sequence={${JSON.stringify(seq)}} className="logo" />
);
`
);
await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  splitting: true,
  format: "esm",
  outdir: join(out, "site"),
  jsx: "automatic",
  alias: { "@": join(root, "src") },
  nodePaths: [join(root, "node_modules")],
  absWorkingDir: root,
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "error",
});
const colors = theme === "dark" ? { bg: "#050a05", fg: "#85FF89" } : { bg: "#FCFCFC", fg: "#1A1A1A" };
writeFileSync(
  join(out, "site/index.html"),
  `<!doctype html><meta charset="utf-8"><title>step</title>
<style>html,body{margin:0;height:100%;background:${colors.bg}}#app{display:flex;align-items:center;justify-content:center;height:100%}
.logo{width:${width}px;height:auto;color:${colors.fg};overflow:visible}</style>
<div id="app"></div><script type="module" src="./entry.js"></script>`
);

const types = { ".html": "text/html", ".js": "text/javascript" };
const server = createServer((req, res) => {
  const file = join(out, "site", decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/$/, "/index.html"));
  try {
    const body = readFileSync(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, r));
const url = `http://127.0.0.1:${server.address().port}/`;

const pad = Math.round(width * 0.12);
const vw = width + pad * 2;
const vh = Math.round(width * (595 / 1341)) + pad * 2;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: vw, height: vh } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
await page.clock.install({ time: 0 });
await page.clock.pauseAt(1000);
await page.goto(url, { waitUntil: "networkidle" });
await page.locator("svg.logo").waitFor();
await page.waitForTimeout(400); // real time: let the morph data chunk load
let now = 0;
const tick = 8;
async function advance(ms) {
  // small ticks so rAF fires at ~120fps like a real browser
  let left = ms;
  while (left > 0) {
    const d = Math.min(tick, left);
    await page.clock.runFor(d);
    left -= d;
  }
  now += ms;
}
const box = await page.locator("svg.logo").boundingBox();
async function fire(upTo) {
  for (const e of events) {
    if (!e.done && e.at <= upTo) {
      if (e.at > now) await advance(e.at - now);
      if (e.k === "in") await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      else await page.mouse.move(2, 2);
      e.done = true;
    }
  }
}
await page.mouse.move(2, 2);
await fire(from);
if (from > now) await advance(from - now);
let n = 0;
const times = [];
for (let t = from; t <= to; t += step) {
  await fire(t);
  if (t > now) await advance(t - now);
  await page.screenshot({ path: join(out, "frames", `f${String(n++).padStart(4, "0")}.png`) });
  times.push(t);
}
const frames = readdirSync(join(out, "frames")).sort();
writeFileSync(
  join(out, "sheet.html"),
  `<!doctype html><style>body{margin:6px;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;background:${colors.bg};font:10px monospace;color:#888}
figure{margin:0}img{width:100%;display:block;border:1px solid rgba(128,128,128,.2)}</style>` +
    frames.map((f, i) => `<figure><img src="frames/${f}"><figcaption>${times[i]}</figcaption></figure>`).join("")
);
const rows = Math.ceil(frames.length / cols);
const cellH = (1300 / cols) * (vh / vw) + 16;
const sheetPage = await browser.newPage({ viewport: { width: 1300, height: Math.ceil(20 + rows * cellH) } });
await sheetPage.goto(`file://${join(out, "sheet.html")}`);
await sheetPage.screenshot({ path: join(out, "sheet.png"), fullPage: true });
await browser.close();
server.close();
console.log(`frames ${frames.length} errors ${errors.length ? errors.join("; ") : "none"} → ${out}/sheet.png`);
