#!/usr/bin/env node
// Functional test for onEnter / frame ctx / leaveSpring plumbing, on the real engine.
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
const root = resolve(process.argv[process.argv.indexOf("--root") + 1]);
const out = join(here, "../runs/fx-hooks");
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "site"), { recursive: true });
writeFileSync(
  join(out, "entry.tsx"),
  `import { createRoot } from "react-dom/client";
import { behaviors } from "@/components/icons/morphs";
const log: string[] = ((window as any).log = []);
const b: any = behaviors.cassette;
const init0 = b.init, enter0 = b.onEnter, frame0 = b.frame;
b.init = () => { log.push("init"); return init0(); };
b.onEnter = (s: any) => { log.push("onEnter"); enter0?.(s); };
let lastLeaving: boolean | null = null;
b.frame = (s: any, t: number, dt: number, ctx: any) => {
  if (ctx.leaving !== lastLeaving) { log.push("frame.leaving=" + ctx.leaving + " progress.len=" + ctx.progress.length + " leave=" + ctx.leave.toFixed(2)); lastLeaving = ctx.leaving; }
  frame0?.(s, t, dt);
};
const { default: VceezyLogo } = await import("@/components/layout/VceezyLogo");
createRoot(document.getElementById("app")!).render(<VceezyLogo morph="hover" sequence={["cassette"]} className="hover" />);
`
);
await esbuild.build({ entryPoints: [join(out, "entry.tsx")], bundle: true, splitting: true, format: "esm", outdir: join(out, "site"), jsx: "automatic", alias: { "@": join(root, "src") }, nodePaths: [join(root, "node_modules")], absWorkingDir: root, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" });
writeFileSync(join(out, "site/index.html"), `<!doctype html><meta charset="utf-8"><style>svg{width:640px;height:auto;margin:40px}</style><div id="app"></div><script type="module" src="./entry.js"></script>`);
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
const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
await page.clock.install({ time: 0 });
await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "networkidle" });
const svg = page.locator("svg.hover");
await svg.waitFor();
await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 20);
const mark = (m) => page.evaluate((m) => window.log.push("--- " + m), m);
await mark("hover (fresh)");
await svg.hover();
await page.clock.runFor(1500);
await mark("leave");
await page.mouse.move(2, 2);
await page.clock.runFor(120);
await mark("re-enter while leaving");
await svg.hover();
await page.clock.runFor(1500);
await mark("leave + settle");
await page.mouse.move(2, 2);
await page.clock.runFor(4000);
await mark("hover again (fresh)");
await svg.hover();
await page.clock.runFor(500);
console.log((await page.evaluate(() => window.log)).join("\n"));
await browser.close();
server.close();
