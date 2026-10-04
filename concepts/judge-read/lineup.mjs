import { readFileSync, writeFileSync } from "fs";
import { execFileSync } from "child_process";
const C = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/concepts";
const items = [
  ["00-current", `${C}/00-current`],
  ["02-persp", `${C}/02-perspective/refined`],
  ["01-driver", `${C}/01-driver/refined`],
  ["03-clef", `${C}/03-clef/refined`],
  ["h1", `${C}/hybrids/h1-flanked/final`],
  ["h2", `${C}/hybrids/h2-perspective-plate/final`],
  ["h3", `${C}/hybrids/h3-clef-speaker/final`],
  ["h4", `${C}/hybrids/h4-clef-of-crescents/final`],
  ["h5", `${C}/hybrids/h5-sub-808/final`],
  ["h6", `${C}/hybrids/h6-plate-unboxed/final`],
];
let cells = "";
for (const [id, dir] of items) {
  let html;
  try { html = readFileSync(`${dir}/still-90.html`, "utf8"); } catch { try { html = readFileSync(`${dir}/still.html`, "utf8"); } catch { continue; } }
  const m = html.match(/<svg[\s\S]*?<\/svg>/);
  if (!m) continue;
  const inner = m[0].replace(/<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  const svg = (w, h, extra="") => `<svg width="${w}" height="${h}" viewBox="0 0 1341 595" style="display:block;overflow:visible;${extra}">${inner}</svg>`;
  cells += `<div class="col"><div class="cap">${id}</div>
    <div class="box">${svg(90,40)}</div>
    <div class="box">${svg(90,40,"filter:blur(1.6px)")}</div>
    <div class="box">${svg(54,24)}</div>
    <div class="box dark">${svg(90,40).replace(/#1A1A1A/g,"#85FF89")}</div>
  </div>`;
}
writeFileSync(`${C}/judge-read/lineup.html`, `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#FCFCFC;font:11px ui-monospace,monospace;color:#6B6B6B;display:flex;gap:6px;padding:12px}
.col{display:flex;flex-direction:column;gap:8px;align-items:center}.box{width:110px;height:56px;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:10px}.dark{background:#050a05}</style>${cells}`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless","--no-sandbox","--disable-gpu","--hide-scrollbars",`--screenshot=${C}/judge-read/lineup.png`,"--window-size=1200,300",`file://${C}/judge-read/lineup.html`],{stdio:"ignore"});
console.log("ok");
