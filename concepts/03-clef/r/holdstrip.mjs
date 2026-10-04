import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs";
const m = await import("../refined.mjs?h=" + Date.now());
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (ps, w) => `<svg width="${w}" viewBox="0 0 1341 595" style="display:block;background:#fff">${ps.map(p => `<path fill="#1a1a1a" d="${d(p.outline)}"/>`).join("")}</svg>`;
const ts = Array.from({ length: 12 }, (_, k) => 0.44 + k * 0.03); // straddle the beat at 0.5 s
const big = ts.map(t => `<div style="border:1px solid #eee">${svg(m.build(m.hold(t)), 195)}<div style="font:10px monospace;color:#888">t=${(t % 0.5).toFixed(2)}s ${t >= 0.5 ? "after" : "before"} kick</div></div>`).join("");
const small = ts.map(t => svg(m.build(m.hold(t)), 90)).join("");
const html = `<!doctype html><body style="margin:0;background:#FCFCFC;padding:8px"><div style="display:grid;grid-template-columns:repeat(6,200px);gap:4px">${big}</div><div style="display:flex;gap:6px;margin-top:10px;background:#fff;padding:6px">${small}</div>`;
const out = process.cwd() + "/hold"; writeFileSync(out + ".html", html);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless","--no-sandbox","--disable-gpu","--hide-scrollbars",`--screenshot=${out}.png`,"--window-size=1240,420",`file://${out}.html`],{stdio:"ignore"});
