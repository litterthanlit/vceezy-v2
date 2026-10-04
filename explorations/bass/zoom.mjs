// node zoom.mjs <concepts.mjs> <name> <out.png> [raw]
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
const WT = "/home/user/vceezy-v2/.claude/worktrees/agent-afc30dec9e671f452";
const kit = await import(`${WT}/scripts/icons/morph-kit.mjs`);
const [, , modPath, name, outPng, raw] = process.argv;
const mod = await import(pathToFileURL(modPath).href + "?" + Date.now());
const pieces = mod[name]();
const dd = (pts) => "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z";
const paths = pieces
  .map((p, i) => `<path d="${dd(raw ? p.outline : kit.resampleClosed(p.outline))}" fill="${raw ? `hsl(${i * 45} 70% 40% / .55)` : "#1a1a1a"}"/>`)
  .join("");
writeFileSync(outPng + ".html", `<body style="margin:0;background:#fff"><svg width="1341" height="595" viewBox="0 0 1341 595">${paths}</svg>`);
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1341, height: 595 } });
await pg.goto("file://" + outPng + ".html");
await pg.screenshot({ path: outPng });
await b.close();
