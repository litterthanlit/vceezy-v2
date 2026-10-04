#!/usr/bin/env node
/**
 * Exact-at-rest check for <VceezyLogo />.
 *
 * Renders the real component (loop + hover instances) under Playwright's fake
 * clock and asserts that whenever the logo is at rest, the ENTIRE <svg>
 * markup is byte-identical to its pristine first render — so every path's `d`
 * equals LOGO_PATHS and no filter / opacity / transform / filter-parameter
 * change lingers anywhere.
 *
 *   node verify-rest.mjs --root . [--seq waveform,bass,cassette] [--theme dark]
 * Exit code 1 on any failure.
 */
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
const seq = opt("seq", "waveform,bass,cassette").split(",");
const out = join(here, "../runs/" + opt("name", "fx-verify"));
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "site"), { recursive: true });
writeFileSync(
  join(out, "entry.tsx"),
  `import { createRoot } from "react-dom/client";
import { behaviors } from "@/components/icons/morphs";
for (const [k, v] of Object.entries(${opt("patch", "{}")})) Object.assign((behaviors as any)[k], v);
const { default: VceezyLogo } = await import("@/components/layout/VceezyLogo");
import { LOGO_PATHS } from "@/components/icons/logo-paths";
(window as any).LOGO_PATHS = LOGO_PATHS;
createRoot(document.getElementById("app")!).render(<>
  <VceezyLogo morph="loop" sequence={${JSON.stringify(seq)}} className="loop" />
  <VceezyLogo morph="hover" sequence={${JSON.stringify(seq)}} className="hover" />
</>);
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
writeFileSync(join(out, "site/index.html"), `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#FCFCFC;color:#1A1A1A}svg{width:640px;height:auto;display:block;margin:40px}</style><div id="app"></div><script type="module" src="./entry.js"></script>`);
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

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.clock.install({ time: 0 });
await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "networkidle" });
await page.locator("svg.loop").waitFor();
await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 20);

const state = (sel) =>
  page.evaluate((sel) => {
    const svg = document.querySelector(sel);
    const paths = [...svg.querySelectorAll("path")];
    const L = window.LOGO_PATHS;
    return { html: svg.outerHTML, logoD: paths.every((p, i) => p.getAttribute("d") === L[i]), filter: !!svg.querySelector("g[filter]") };
  }, sel);

const pristine = { loop: (await state("svg.loop")).html, hover: (await state("svg.hover")).html };
const failures = [];
const lines = [];
const check = (label, sel, s) => {
  if (!s.logoD) return failures.push(`${label}: paths not at logo`);
  if (s.html !== pristine[sel]) failures.push(`${label}: d is exact but svg markup differs from pristine render`);
};

// ---- loop: one full cycle --------------------------------------------------
const STEP = 16;
const END = 24000;
let restFrames = 0;
let movingFrames = 0;
let gooFrames = 0;
let gooAtRest = 0;
let mismatchAtRest = 0;
const rests = [];
let cur = null;
for (let t = 0; t <= END; t += STEP) {
  if (t) await page.clock.runFor(STEP);
  const s = await state("svg.loop");
  if (s.filter) gooFrames++;
  if (s.logoD) {
    restFrames++;
    if (s.filter) gooAtRest++;
    if (s.html !== pristine.loop) mismatchAtRest++;
    if (!cur) rests.push((cur = { a: t, b: t }));
    else cur.b = t;
  } else {
    movingFrames++;
    cur = null;
  }
}
lines.push(`loop (${seq.join("→")}), ${END / 1000}s @ ${STEP}ms: ${restFrames} rest frames, ${movingFrames} moving, goo attached on ${gooFrames} moving frames`);
lines.push(`  rest intervals: ${rests.map((r) => `${r.a}-${r.b}`).join(", ")}`);
lines.push(`  rest frames whose full svg markup != pristine: ${mismatchAtRest}; rest frames with filter attached: ${gooAtRest}`);
if (mismatchAtRest) failures.push(`loop: ${mismatchAtRest} rest frames differ from pristine markup`);
if (gooAtRest) failures.push(`loop: filter attached at rest on ${gooAtRest} frames`);
if (rests.length < seq.length + 1) failures.push(`loop: expected >= ${seq.length + 1} rest intervals (start, between morphs, end), got ${rests.length}`);
if (!gooFrames && args.includes("--expect-goo")) failures.push("loop: goo filter never attached (expected mid-flight)");

// ---- hover: enter / leave / re-enter at awkward moments ------------------
const hover = page.locator("svg.hover");
const runs = [
  ["leave mid-transit (120ms)", [120]],
  ["leave during hold (2000ms)", [2000]],
  ["leave, re-enter mid-return, leave (300/420/560ms)", [300, 420, 560]],
  ["rapid flicker (40/80/120/160/200ms)", [40, 80, 120, 160, 200]],
  ["leave in 2nd shape (6500ms)", [6500]],
  ["leave after a full cycle (21000ms)", [21000]],
];
for (const [label, toggles] of runs) {
  await hover.hover();
  let inside = true;
  let t = 0;
  for (const at of toggles) {
    await page.clock.runFor(at - t);
    t = at;
    if (inside) await page.mouse.move(2, 2);
    else await hover.hover();
    inside = !inside;
  }
  if (inside) await page.mouse.move(2, 2);
  await page.clock.runFor(5000);
  const s = await state("svg.hover");
  const before = failures.length;
  check(`hover: ${label}`, "hover", s);
  lines.push(`hover: ${label}: ${failures.length === before ? "EXACT (markup == pristine)" : "FAIL"}`);
}
await browser.close();
server.close();
if (errors.length) failures.push(...errors.map((e) => `page error: ${e}`));
const report = lines.join("\n") + `\n\nRESULT: ${failures.length ? "FAIL\n  " + failures.join("\n  ") : "PASS"}\n`;
writeFileSync(join(out, "verify.txt"), report);
console.log(report);
process.exit(failures.length ? 1 : 0);
