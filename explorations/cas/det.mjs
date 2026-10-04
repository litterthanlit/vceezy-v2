#!/usr/bin/env node
/**
 * Deterministic logo morph recorder (cassette agent's private copy of the
 * shared harness). Uses Playwright's fake clock so frames are exact.
 *
 *   node det.mjs --root <repo> --out <dir> [--seq cassette] [--duration 9000]
 *        [--fps 30] [--width 640] [--theme light|dark] [--no-build]
 *        [--sheet-every 3] [--hover-out <ms>]   (simulate pointer leave at ms)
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
const seq = opt("seq", "cassette").split(",");
const duration = Number(opt("duration", 9000));
const fps = Number(opt("fps", 30));
const width = Number(opt("width", 640));
const theme = opt("theme", "light");
const sheetEvery = Number(opt("sheet-every", 3));
const hoverOut = opt("hover-out", null);
// --events "out@1500,in@1800,out@4000" (ms); implies hover mode, pointer starts inside
const events = (opt("events", hoverOut ? `out@${hoverOut}` : "") || "").split(",").filter(Boolean).map((e) => {
  const [kind, at] = e.split("@");
  return { kind, at: Number(at) };
});
const mode = events.length ? "hover" : "loop";

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "frames"), { recursive: true });
mkdirSync(join(out, "site"), { recursive: true });
if (!flag("no-build")) execFileSync("node", ["scripts/icons/build-icons.mjs"], { cwd: root, stdio: "inherit" });

const entry = join(out, "entry.tsx");
writeFileSync(
  entry,
  `import { createRoot } from "react-dom/client";
import VceezyLogo from "@/components/layout/VceezyLogo";
createRoot(document.getElementById("app")!).render(
  <VceezyLogo morph="${mode}" sequence={${JSON.stringify(seq)}} className="logo" />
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

const pad = 24;
const vw = width + pad * 2;
const vh = Math.round(width * (595 / 1341)) + pad * 2;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
await page.clock.install({ time: 0 });
await page.clock.pauseAt(1000);
await page.goto(url, { waitUntil: "load" });
const svg = page.locator("svg.logo");
await svg.waitFor();
// Let the lazy chunk load & IntersectionObserver fire (real time; fake clock paused).
await page.waitForTimeout(400);
await page.clock.runFor(20);
await page.waitForTimeout(200);
if (mode === "hover") {
  await svg.hover();
}
const step = 1000 / fps;
const n = Math.round(duration / step);
const box = await svg.boundingBox();
const readPaths = () => page.$$eval("svg.logo path", (els) => els.map((e) => [e.getAttribute("d"), e.getAttribute("opacity")]));
const initial = await readPaths();
let ev = 0;
for (let i = 0; i < n; i++) {
  while (ev < events.length && i * step >= events[ev].at) {
    if (events[ev].kind === "out") await page.mouse.move(2, 2);
    else await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    ev++;
  }
  await page.clock.runFor(step);
  await page.screenshot({ path: join(out, "frames", `f${String(i).padStart(4, "0")}.png`) });
}
const final = await readPaths();
const exact = final.every(([d, o], i) => d === initial[i][0] && o === null);
await browser.close();
server.close();

execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-framerate", String(fps), "-i", join(out, "frames/f%04d.png"), "-c:v", "libvpx-vp9", "-b:v", "1M", "-pix_fmt", "yuv420p", join(out, "video.webm")]);
// contact sheet: every Nth frame
const frames = readdirSync(join(out, "frames")).sort();
const pick = frames.filter((_, i) => i % sheetEvery === 0);
writeFileSync(
  join(out, "sheet.html"),
  `<!doctype html><style>body{margin:6px;display:grid;grid-template-columns:repeat(8,1fr);gap:4px;background:${colors.bg};font:9px monospace;color:#888}
figure{margin:0}img{width:100%;display:block;border:1px solid rgba(128,128,128,.2)}</style>` +
    pick.map((f) => `<figure><img src="frames/${f}"><figcaption>${((Number(f.slice(1, 5)) + 1) * step / 1000).toFixed(2)}s</figcaption></figure>`).join("")
);
const rows = Math.ceil(pick.length / 8);
const b2 = await chromium.launch();
const sp = await b2.newPage({ viewport: { width: 1600, height: 100 + rows * 110 } });
await sp.goto(`file://${join(out, "sheet.html")}`);
await sp.screenshot({ path: join(out, "sheet.png"), fullPage: true });
await b2.close();
const report = `frames: ${frames.length} @${fps}fps\nseq: ${seq.join(",")}\nmode: ${mode}${events.length ? ` events ${events.map((e) => e.kind + "@" + e.at).join(",")}` : ""}\nexactLogoAtEnd: ${exact}\nerrors: ${errors.length ? "\n  " + errors.join("\n  ") : "none"}\n`;
writeFileSync(join(out, "report.txt"), report);
console.log(report + `out: ${out}`);
