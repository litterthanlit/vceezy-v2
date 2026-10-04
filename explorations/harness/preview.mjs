#!/usr/bin/env node
/**
 * Logo morph preview harness — renders the REAL <VceezyLogo /> component
 * (bundled with esbuild, no Next dev server) and records it with Playwright.
 *
 * Usage:
 *   node preview.mjs --root <repo root> --out <dir> [--seq waveform,bass,cassette]
 *                    [--duration 12000] [--interval 200] [--width 640]
 *                    [--theme light|dark] [--no-build]
 *
 * Outputs in --out:
 *   video.webm   real-time recording (~25fps)
 *   frames/      PNG every --interval ms
 *   sheet.png    contact sheet of all frames
 *   report.txt   console errors, frame count
 *
 * Each repo root (e.g. a git worktree) needs node_modules — a symlink to the
 * main checkout's node_modules is fine.
 */
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync, existsSync } from "node:fs";
import { join, resolve, extname, dirname } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const esbuild = require(join(here, "../tools/node_modules/esbuild"));
const globalRoot = execFileSync("npm", ["root", "-g"]).toString().trim();
const { chromium } = require(join(globalRoot, "playwright"));

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? def : args[i + 1];
};
const flag = (name) => args.includes(`--${name}`);

const root = resolve(opt("root", process.cwd()));
const out = resolve(opt("out", join(root, ".morph-preview")));
const seq = opt("seq", "waveform,bass,cassette").split(",");
const duration = Number(opt("duration", 12000));
const interval = Number(opt("interval", 200));
const width = Number(opt("width", 640));
const theme = opt("theme", "light");

if (!existsSync(join(root, "node_modules"))) {
  console.error(`no node_modules in ${root} — symlink it: ln -s /home/user/vceezy-v2/node_modules ${root}/node_modules`);
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "frames"), { recursive: true });
mkdirSync(join(out, "site"), { recursive: true });

if (!flag("no-build")) execFileSync("node", ["scripts/icons/build-icons.mjs"], { cwd: root, stdio: "inherit" });

// ---- bundle ---------------------------------------------------------------
const entry = join(out, "entry.tsx");
writeFileSync(
  entry,
  `import { createRoot } from "react-dom/client";
import VceezyLogo from "@/components/layout/VceezyLogo";
createRoot(document.getElementById("app")!).render(
  <VceezyLogo morph="loop" sequence={${JSON.stringify(seq)}} className="logo" />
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
  `<!doctype html><meta charset="utf-8"><title>morph preview</title>
<style>html,body{margin:0;height:100%;background:${colors.bg}}#app{display:flex;align-items:center;justify-content:center;height:100%}
.logo{width:${width}px;height:auto;color:${colors.fg}}</style>
<div id="app"></div><script type="module" src="./entry.js"></script>`
);

// ---- serve ----------------------------------------------------------------
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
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

// ---- record ---------------------------------------------------------------
const vw = width + 160;
const vh = Math.round(width * (595 / 1341)) + 120;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, recordVideo: { dir: join(out, "video-tmp"), size: { width: vw, height: vh } } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
await page.goto(url, { waitUntil: "networkidle" });
const svg = page.locator("svg.logo");
await svg.waitFor();
const t0 = Date.now();
let n = 0;
while (Date.now() - t0 < duration) {
  await svg.screenshot({ path: join(out, "frames", `f${String(n++).padStart(3, "0")}.png`) });
  await page.waitForTimeout(interval);
}
await ctx.close();
const vids = readdirSync(join(out, "video-tmp"));
if (vids[0]) execFileSync("mv", [join(out, "video-tmp", vids[0]), join(out, "video.webm")]);
rmSync(join(out, "video-tmp"), { recursive: true, force: true });

// ---- contact sheet ----------------------------------------------------------
const frames = readdirSync(join(out, "frames")).sort();
writeFileSync(
  join(out, "sheet.html"),
  `<!doctype html><style>body{margin:8px;display:grid;grid-template-columns:repeat(6,1fr);gap:6px;background:${colors.bg};font:10px monospace;color:#888}
figure{margin:0}img{width:100%;display:block;border:1px solid rgba(128,128,128,.2)}</style>` +
    frames.map((f, i) => `<figure><img src="frames/${f}"><figcaption>${((i * (duration / frames.length)) / 1000).toFixed(1)}s</figcaption></figure>`).join("")
);
const rows = Math.ceil(frames.length / 6);
const sheetPage = await browser.newPage({ viewport: { width: 1300, height: 200 + rows * 120 } });
await sheetPage.goto(`file://${join(out, "sheet.html")}`);
await sheetPage.screenshot({ path: join(out, "sheet.png"), fullPage: true });
await browser.close();
server.close();

const report = `frames: ${frames.length}\nseq: ${seq.join(",")}\nerrors: ${errors.length ? "\n  " + errors.join("\n  ") : "none"}\n`;
writeFileSync(join(out, "report.txt"), report);
console.log(report + `out: ${out}`);
