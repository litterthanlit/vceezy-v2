#!/usr/bin/env node
// Real-time perf check: bundles the real VceezyLogo (loop mode) and records
// rAF frame gaps + CDP script/layout/paint time over a full morph cycle.
//   node perf.mjs --root . [--width 640] [--duration 16000] [--fx '{...}']
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve, extname, dirname } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const esbuild = require(join(here, "../tools/node_modules/esbuild"));
const { chromium } = require(join(execFileSync("npm", ["root", "-g"]).toString().trim(), "playwright"));
const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};
const root = resolve(opt("root", process.cwd()));
const width = Number(opt("width", 640));
const duration = Number(opt("duration", 16000));
const out = join(here, "../runs/fx-perf");
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "site"), { recursive: true });
writeFileSync(
  join(out, "entry.tsx"),
  `import { createRoot } from "react-dom/client";
const { behaviors } = await import("@/components/icons/morphs");
for (const [k, v] of Object.entries(${opt("patch", "{}")})) Object.assign((behaviors as any)[k], v);
const { default: VceezyLogo } = await import("@/components/layout/VceezyLogo");
const gaps: number[] = []; let last = 0;
const tick = (t: number) => { if (last) gaps.push(t - last); last = t; requestAnimationFrame(tick); };
requestAnimationFrame(tick);
(window as any).gaps = gaps;
createRoot(document.getElementById("app")!).render(<VceezyLogo morph="loop" className="logo" />);
`
);
await esbuild.build({
  entryPoints: [join(out, "entry.tsx")],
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
writeFileSync(join(out, "site/index.html"), `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#FCFCFC}.logo{width:${width}px;height:auto;color:#1A1A1A;margin:40px}</style><div id="app"></div><script type="module" src="./entry.js"></script>`);
const server = createServer((req, res) => {
  const file = join(out, "site", new URL(req.url, "http://x").pathname.replace(/^\/$/, "/index.html"));
  try {
    const body = readFileSync(file);
    res.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript" }[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch({ args: ["--disable-gpu-vsync", "--enable-gpu-rasterization"] });
const page = await browser.newPage({ viewport: { width: width + 100, height: 500 } });
const cdp = await page.context().newCDPSession(page);
await cdp.send("Performance.enable");
await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "networkidle" });
const m0 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
await page.waitForTimeout(duration);
const m1 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
const gaps = await page.evaluate(() => window.gaps);
await browser.close();
server.close();
const d = (k) => ((m1[k] - m0[k]) * 1000).toFixed(0);
gaps.sort((a, b) => a - b);
const pct = (q) => gaps[Math.floor(gaps.length * q)]?.toFixed(1);
console.log(`frames ${gaps.length} in ${duration}ms (${((gaps.length / duration) * 1000).toFixed(1)} fps); gap p50 ${pct(0.5)} p95 ${pct(0.95)} p99 ${pct(0.99)} max ${gaps.at(-1)?.toFixed(1)}ms; >25ms: ${gaps.filter((g) => g > 25).length}`);
console.log(`CDP over ${duration}ms: script ${d("ScriptDuration")}ms, layout ${d("LayoutDuration")}ms, style ${d("RecalcStyleDuration")}ms, task ${d("TaskDuration")}ms`);
