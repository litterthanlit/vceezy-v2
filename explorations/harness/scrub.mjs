#!/usr/bin/env node
/**
 * Deterministic scrub harness for the logo morph. Renders the REAL
 * <VceezyLogo /> under Playwright's fake clock, steps virtual time in exact
 * increments and captures the svg markup every step — so in-betweens are
 * sampled densely regardless of screenshot speed.
 *
 *   node scrub.mjs --root . --out <dir> [--seq waveform,bass,cassette]
 *       [--end 16000] [--step 33] [--from 0] [--to 99999] [--cols 10]
 *       [--width 640] [--cell 200] [--theme light|dark] [--video] [--fps 60]
 *       [--verify] [--no-build]
 *
 * Outputs: sheet.png (frames from..to), video.mp4 (--video, exact-time frames),
 * verify.txt (--verify: exact-at-rest invariant + hover/leave check).
 */
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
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
const out = resolve(opt("out", join(root, ".morph-scrub")));
const seq = opt("seq", "waveform,bass,cassette").split(",");
const end = Number(opt("end", 16000));
const step = Number(opt("step", 33));
const from = Number(opt("from", 0));
const to = Number(opt("to", 1e9));
const cols = Number(opt("cols", 10));
const width = Number(opt("width", 640));
const cell = Number(opt("cell", 200));
const fps = Number(opt("fps", 60));
const theme = opt("theme", "light");
const colors = theme === "dark" ? { bg: "#050a05", fg: "#85FF89" } : { bg: "#FCFCFC", fg: "#1A1A1A" };

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "site"), { recursive: true });
if (!flag("no-build")) execFileSync("node", ["scripts/icons/build-icons.mjs"], { cwd: root, stdio: "inherit" });

const entry = join(out, "entry.tsx");
writeFileSync(
  entry,
  `import { createRoot } from "react-dom/client";
const { behaviors } = await import("@/components/icons/morphs");
for (const [k, v] of Object.entries(${opt("patch", "{}")})) Object.assign((behaviors as any)[k], v);
const { default: VceezyLogo } = await import("@/components/layout/VceezyLogo");
const { loadMorphData } = await import("@/components/icons/logo-morph");
const { LOGO_PATHS } = await import("@/components/icons/logo-paths");
(window as any).LOGO_PATHS = LOGO_PATHS;
loadMorphData().then(() => {
  createRoot(document.getElementById("app")!).render(<>
    <VceezyLogo morph="loop" sequence={${JSON.stringify(seq)}} className="logo" />
    <VceezyLogo morph="hover" sequence={${JSON.stringify(seq)}} className="hover" />
  </>);
});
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
writeFileSync(
  join(out, "site/index.html"),
  `<!doctype html><meta charset="utf-8"><title>scrub</title>
<style>html,body{margin:0;background:${colors.bg};color:${colors.fg}}#app{display:flex;flex-direction:column;align-items:center;gap:40px;padding:40px}
.logo,.hover{width:${width}px;height:auto;color:${colors.fg}}</style>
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

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: width + 100, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
await page.clock.install({ time: 0 });
await page.goto(url, { waitUntil: "networkidle" });
await page.locator("svg.logo").waitFor();
const now0 = await page.evaluate(() => Date.now());
await page.clock.pauseAt(now0 + 20);

// Per step: svg markup + rest-check data.
const interrupt = opt("interrupt", "");
const target = interrupt ? "svg.hover" : "svg.logo";
const snap = () =>
  page.evaluate((sel) => {
    const svg = document.querySelector(sel);
    const paths = [...svg.querySelectorAll("path")];
    const L = window.LOGO_PATHS;
    const exact = paths.every((p, i) => p.getAttribute("d") === L[i]);
    const stray = [];
    for (const el of svg.querySelectorAll("*")) {
      if (el.tagName === "path") {
        for (const a of el.getAttributeNames()) if (!["d", "fill"].includes(a)) stray.push(`path.${a}`);
      }
      if (el.tagName === "g") for (const a of el.getAttributeNames()) if (["filter", "opacity", "transform", "style"].includes(a)) stray.push(`g.${a}=${el.getAttribute(a)}`);
    }
    for (const a of ["filter", "style", "transform", "opacity"]) if (svg.hasAttribute(a)) stray.push(`svg.${a}`);
    return { html: svg.outerHTML, exact, stray };
  }, target);

const frames = [];
const t0 = Date.now();
// --interrupt "300,700": hover at 0, leave at 300, re-enter at 700, ...
const toggles = interrupt ? interrupt.split(",").map(Number) : [];
if (interrupt) await page.locator("svg.hover").hover();
let inside = true;
for (let t = 0; t <= end; t += step) {
  if (t > 0) await page.clock.runFor(step);
  while (toggles.length && toggles[0] <= t) {
    toggles.shift();
    if (inside) await page.mouse.move(2, 2);
    else await page.locator("svg.hover").hover();
    inside = !inside;
  }
  const s = await snap();
  frames.push({ t, ...s });
}
// Largest single-frame point jump (logo units) per frame, to spot pops.
const ptsOf = (html) => [...html.matchAll(/ d="([^"]+)"/g)].map((m) => (m[1].match(/-?\d+\.?\d*/g) || []).map(Number));
let jumps = [];
for (let i = 1; i < frames.length; i++) {
  const a = ptsOf(frames[i - 1].html);
  const b = ptsOf(frames[i].html);
  let mx = 0;
  for (let j = 0; j < 8; j++) {
    if (!a[j] || !b[j] || a[j].length !== b[j].length) continue;
    for (let k = 0; k + 1 < a[j].length; k += 2) mx = Math.max(mx, Math.hypot(a[j][k] - b[j][k], a[j][k + 1] - b[j][k + 1]));
  }
  jumps.push([frames[i].t, Math.round(mx)]);
}
writeFileSync(join(out, "jumps.txt"), jumps.map((j) => j.join(" ")).join("\n"));
console.log(`captured ${frames.length} frames in ${Date.now() - t0}ms`);
writeFileSync(join(out, "frames.json"), JSON.stringify(frames.map(({ t, html, exact }) => ({ t, html, exact }))));

let verify = "";
if (flag("verify")) {
  // Rest intervals: runs of frames where the svg is exactly the logo.
  const rests = [];
  let cur = null;
  for (const f of frames) {
    if (f.exact && !f.stray.length) {
      if (!cur) rests.push((cur = { a: f.t, b: f.t }));
      else cur.b = f.t;
    } else cur = null;
  }
  const strayAtExact = frames.filter((f) => f.exact && f.stray.length).map((f) => `${f.t}ms ${f.stray.join(",")}`);
  verify += `loop: ${rests.length} exact-rest intervals: ${rests.map((r) => `${r.a}-${r.b}ms`).join(" ")}\n`;
  verify += `loop: frames exact-d but with stray attrs: ${strayAtExact.length ? strayAtExact.slice(0, 10).join("; ") : "none"}\n`;

  // Hover mode: enter, leave mid-morph, settle, check exact.
  const hover = page.locator("svg.hover");
  const check = () =>
    page.evaluate(() => {
      const svg = document.querySelector("svg.hover");
      const L = window.LOGO_PATHS;
      const paths = [...svg.querySelectorAll("path")];
      const bad = paths.map((p, i) => (p.getAttribute("d") === L[i] ? null : i)).filter((x) => x !== null);
      const attrs = paths.flatMap((p) => p.getAttributeNames().filter((a) => !["d", "fill"].includes(a)));
      const svgAttrs = ["filter", "style", "transform", "opacity"].filter((a) => svg.hasAttribute(a));
      const gAttrs = [...svg.querySelectorAll("g")].flatMap((g) => g.getAttributeNames().filter((a) => ["filter", "opacity", "transform", "style"].includes(a)));
      return { bad, attrs, svgAttrs, gAttrs };
    });
  const runs = [
    ["enter, leave at 400ms (mid-transit)", 400],
    ["enter, leave at 2500ms (holding waveform)", 2500],
    ["enter, leave at 9000ms (somewhere in bass/cassette)", 9000],
    ["enter, leave at 15500ms (full cycle)", 15500],
  ];
  for (const [label, ms] of runs) {
    await hover.hover();
    await page.clock.runFor(ms);
    const mid = await check();
    await page.mouse.move(2, 2);
    await page.clock.runFor(6000);
    const r = await check();
    const ok = !r.bad.length && !r.attrs.length && !r.svgAttrs.length && !r.gAttrs.length;
    verify += `hover: ${label}: mid-morph moved=${mid.bad.length}/8 → after settle ${ok ? "EXACT, no stray attrs" : "FAIL " + JSON.stringify(r)}\n`;
  }
  writeFileSync(join(out, "verify.txt"), verify);
  console.log(verify);
}

// ---- contact sheet ----------------------------------------------------------
const sel = frames.filter((f) => f.t >= from && f.t <= to);
const sheetHtml = (list, cw) => `<!doctype html><style>body{margin:8px;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:4px;background:${colors.bg};color:${colors.fg};font:9px monospace}
figure{margin:0;border:1px solid rgba(128,128,128,.18);padding:4px}figure svg{width:100%;height:auto;display:block;color:${colors.fg}}figcaption{color:#888}</style>` +
  list.map((f) => `<figure>${f.html.replace(/ width="90" height="40"/, "")}<figcaption>${f.t}ms${f.exact ? " ·exact" : ""}</figcaption></figure>`).join("");
writeFileSync(join(out, "sheet.html"), sheetHtml(sel, cell));
const sp = await browser.newPage({ viewport: { width: cols * (cell + 4) + 20, height: 400 } });
await sp.goto(`file://${join(out, "sheet.html")}`);
await sp.screenshot({ path: join(out, "sheet.png"), fullPage: true });

// ---- exact-time video ---------------------------------------------------------
if (flag("video")) {
  mkdirSync(join(out, "vframes"), { recursive: true });
  const vp = await browser.newPage({ viewport: { width: width + 80, height: Math.round(width * (595 / 1341)) + 80 } });
  await vp.setContent(`<!doctype html><style>html,body{margin:0;height:100%;background:${colors.bg}}#c{display:flex;align-items:center;justify-content:center;height:100%;color:${colors.fg}}#c svg{width:${width}px;height:auto}</style><div id="c"></div>`);
  const every = Math.max(1, Math.round(1000 / fps / step));
  let n = 0;
  for (let i = 0; i < frames.length; i += every) {
    await vp.evaluate((h) => (document.getElementById("c").innerHTML = h), frames[i].html);
    await vp.screenshot({ path: join(out, "vframes", `v${String(n++).padStart(4, "0")}.png`) });
  }
  const rate = 1000 / (every * step);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(rate), "-i", join(out, "vframes/v%04d.png"), "-pix_fmt", "yuv420p", "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", join(out, "video.mp4")]);
  rmSync(join(out, "vframes"), { recursive: true, force: true });
  console.log(`video: ${n} frames @ ${rate.toFixed(1)}fps`);
}

await browser.close();
server.close();
const report = `frames: ${frames.length} (step ${step}ms)\nseq: ${seq.join(",")}\nerrors: ${errors.length ? "\n  " + errors.join("\n  ") : "none"}\n${verify}`;
writeFileSync(join(out, "report.txt"), report);
console.log(report + `out: ${out}`);
