// node mksheet.mjs <run dir> <fromMs> <toMs> [cols=6] [frameStepMs=40] [out=sub.png]
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
const [, , dirArg, from, to, cols = 6, fstep = 40, outName = "sub.png"] = process.argv;
const dir = (await import("node:path")).resolve(dirArg);
const frames = readdirSync(join(dir, "frames")).sort();
const pick = frames.map((f, i) => [f, i * Number(fstep)]).filter(([, t]) => t >= Number(from) && t <= Number(to));
writeFileSync(
  join(dir, "sub.html"),
  `<!doctype html><style>body{margin:6px;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;background:#FCFCFC;font:11px monospace;color:#888}figure{margin:0}img{width:100%;display:block;border:1px solid rgba(128,128,128,.2)}</style>` +
    pick.map(([f, t]) => `<figure><img src="frames/${f}"><figcaption>${(t / 1000).toFixed(2)}s</figcaption></figure>`).join("")
);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1600, height: 200 } });
await p.goto("file://" + join(dir, "sub.html"));
await p.screenshot({ path: join(dir, outName), fullPage: true });
await b.close();
console.log(join(dir, outName), pick.length);
