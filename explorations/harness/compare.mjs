#!/usr/bin/env node
// Stack several scrub runs as rows:
//   node compare.mjs --out sheet.png --from 600 --to 1000 --every 2 --cell 150 --theme light label=dir label=dir ...
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require(join(execFileSync("npm", ["root", "-g"]).toString().trim(), "playwright"));
const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};
const out = resolve(opt("out"));
const from = +opt("from", 0);
const to = +opt("to", 1e9);
const every = +opt("every", 1);
const cell = +opt("cell", 150);
const theme = opt("theme", "light");
const times = opt("times", "") ? opt("times").split(",").map(Number) : null;
const colors = theme === "dark" ? { bg: "#050a05", fg: "#85FF89" } : { bg: "#FCFCFC", fg: "#1A1A1A" };
const runs = args
  .filter((a, i) => a.includes("=") && !a.startsWith("--") && !args[i - 1]?.startsWith("--"))
  .map((a) => {
    const [label, dir] = a.split("=");
    return { label, frames: JSON.parse(readFileSync(join(dir, "frames.json"), "utf8")) };
  });
const wrap = +opt("cols", 0);
let cols = 0;
const rows = runs.map(({ label, frames }) => {
  const sel = times ? frames.filter((f) => times.includes(f.t)) : frames.filter((f) => f.t >= from && f.t <= to).filter((_, i) => i % every === 0);
  const per = wrap || sel.length;
  cols = Math.max(cols, Math.min(per, sel.length));
  let html = "";
  for (let i = 0; i < sel.length; i += per) {
    html += `<div class="lab">${i ? "" : label}</div>` + sel.slice(i, i + per).map((f) => `<figure>${f.html.replace(/ width="90" height="40"/, "")}<figcaption>${f.t}</figcaption></figure>`).join("");
    for (let j = sel.slice(i, i + per).length; j < per; j++) html += "<div></div>";
  }
  return html;
});
const html =
  `<!doctype html><style>body{margin:6px;display:grid;grid-template-columns:70px repeat(${cols},${cell}px);gap:3px;background:${colors.bg};color:${colors.fg};font:9px monospace}
figure{margin:0;border:1px solid rgba(128,128,128,.15);padding:2px}figure svg{width:100%;height:auto;display:block}figcaption{color:#999;font-size:8px}.lab{font-size:10px;align-self:center;word-break:break-all}</style>` +
  rows.join("");
writeFileSync(out.replace(/\.png$/, ".html"), html);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 90 + cols * (cell + 3), height: 300 } });
await p.goto(`file://${out.replace(/\.png$/, ".html")}`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log(out);
