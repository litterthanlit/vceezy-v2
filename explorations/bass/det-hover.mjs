#!/usr/bin/env node
// Deterministic morph recorder (Playwright fake clock): exact frame times.
// node det.mjs --root <wt> --out <dir> [--seq bass] [--duration 9000] [--step 40] [--width 640]
//   [--sheet-step 80] [--from 0] [--to 99999] [--theme light|dark] [--no-build] [--cols 8]
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const esbuild = require("/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/tools/node_modules/esbuild");
const { chromium } = require("/opt/node22/lib/node_modules/playwright");

const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};
const flag = (n) => args.includes(`--${n}`);
const root = resolve(opt("root", process.cwd()));
const out = resolve(opt("out"));
const seq = opt("seq", "bass").split(",");
const duration = Number(opt("duration", 9000));
const step = Number(opt("step", 40));
const width = Number(opt("width", 640));
const sheetStep = Number(opt("sheet-step", 80));
const from = Number(opt("from", 0));
const to = Number(opt("to", 1e9));
const cols = Number(opt("cols", 8));
const theme = opt("theme", "light");

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "frames"), { recursive: true });
mkdirSync(join(out, "site"), { recursive: true });
if (!flag("no-build")) execFileSync("node", ["scripts/icons/build-icons.mjs"], { cwd: root, stdio: "ignore" });

const entry = join(out, "entry.tsx");
writeFileSync(
  entry,
  `import { createRoot } from "react-dom/client";
import VceezyLogo from "@/components/layout/VceezyLogo";
createRoot(document.getElementById("app")!).render(<VceezyLogo morph="hover" sequence={${JSON.stringify(seq)}} className="logo" />);`
);
await esbuild.build({
  entryPoints: [entry],
  bundle: true,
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
  `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:${colors.bg}}#app{display:flex;align-items:center;justify-content:center;height:100%}
.logo{width:${width}px;height:auto;color:${colors.fg}}</style><div id="app"></div><script type="module" src="./entry.js"></script>`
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

const pad = Math.max(40, Math.round(width * 0.15));
const vw = width + pad * 2;
const vh = Math.round(width * (595 / 1341)) + pad * 2;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
await page.clock.install({ time: 0 });
await page.goto(url, { waitUntil: "load" });
await page.locator("svg.logo").waitFor();
// let the lazy data chunk load (real time), engine waits in leadIn on the fake clock
await page.waitForTimeout(300);
await page.clock.pauseAt(600);
let n = 0;
const events = (opt("events", "0:in,1800:out,2100:in,4200:out")).split(",").map((e) => e.split(":")).map(([t, a]) => [Number(t), a]);
const box = await page.locator("svg.logo").boundingBox();
for (let t = 0; t <= duration; t += step) {
  for (const [et, a] of events) if (et >= t && et < t + step) {
    if (a === "in") await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    else await page.mouse.move(2, 2);
  }
  await page.screenshot({ path: join(out, "frames", `f${String(n++).padStart(4, "0")}.png`) });
  await page.clock.runFor(step);
}
await browser.close();
server.close();

const fps = 1000 / step;
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(out, "frames/f%04d.png"), "-c:v", "libvpx-vp9", "-b:v", "1M", "-pix_fmt", "yuv420p", join(out, "video.webm")]);

// sheet
const frames = readdirSync(join(out, "frames")).sort();
const pick = frames.map((f, i) => [f, i * step]).filter(([, t]) => t >= from && t <= to && Math.round(t / step) % Math.round(sheetStep / step) === 0);
const b2 = await chromium.launch();
writeFileSync(
  join(out, "sheet.html"),
  `<!doctype html><style>body{margin:8px;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;background:${colors.bg};font:10px monospace;color:#888}figure{margin:0}img{width:100%;display:block;border:1px solid rgba(128,128,128,.2)}</style>` +
    pick.map(([f, t]) => `<figure><img src="frames/${f}"><figcaption>${(t / 1000).toFixed(2)}s</figcaption></figure>`).join("")
);
const rows = Math.ceil(pick.length / cols);
const sp = await b2.newPage({ viewport: { width: 1600, height: 100 + rows * 110 } });
await sp.goto(`file://${join(out, "sheet.html")}`);
await sp.screenshot({ path: join(out, "sheet.png"), fullPage: true });
await b2.close();
console.log(`frames ${frames.length}, sheet ${pick.length}, errors: ${errors.length ? errors.join("\n") : "none"}\n${out}`);
