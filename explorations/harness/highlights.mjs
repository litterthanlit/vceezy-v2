#!/usr/bin/env node
// One row per transition window: node highlights.mjs <run dir> <out.png> <theme> "label:from-to" ...
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require(join(execFileSync("npm", ["root", "-g"]).toString().trim(), "playwright"));
const [dir, outArg, theme, ...wins] = process.argv.slice(2);
const out = resolve(outArg);
const colors = theme === "dark" ? { bg: "#050a05", fg: "#85FF89" } : { bg: "#FCFCFC", fg: "#1A1A1A" };
const frames = JSON.parse(readFileSync(join(dir, "frames.json"), "utf8"));
const COLS = 10;
const cell = 150;
let html = `<!doctype html><style>body{margin:8px;display:grid;grid-template-columns:80px repeat(${COLS},${cell}px);gap:3px;background:${colors.bg};color:${colors.fg};font:10px monospace}
figure{margin:0;padding:2px;border:1px solid rgba(128,128,128,.15)}figure svg{width:100%;height:auto;display:block}figcaption{color:#888;font-size:8px}.lab{align-self:center}</style>`;
for (const w of wins) {
  const [label, range] = w.split(":");
  const [a, b] = range.split("-").map(Number);
  const sel = frames.filter((f) => f.t >= a && f.t <= b);
  const pick = Array.from({ length: COLS }, (_, i) => sel[Math.round((i * (sel.length - 1)) / (COLS - 1))]);
  html += `<div class="lab">${label}</div>` + pick.map((f) => `<figure>${f.html.replace(/ width="90" height="40"/, "")}<figcaption>${f.t}ms</figcaption></figure>`).join("");
}
writeFileSync(out.replace(/\.png$/, ".html"), html);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 110 + COLS * (cell + 3), height: 300 } });
await p.goto(`file://${out.replace(/\.png$/, ".html")}`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log(out);
