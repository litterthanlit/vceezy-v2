// node beat.mjs out.png  -> one beat sampled at 12 frames (parametric, from stateAt)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
const { pieces, stateAt } = await import(`./concept.mjs?t=${Date.now()}`);
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const out = process.argv[2];
const T = Array.from({ length: 12 }, (_, i) => i / 12);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const W = 290;
const html = `<!doctype html><body style="margin:0;background:#FCFCFC;font:11px monospace;color:#6B6B6B;display:grid;grid-template-columns:repeat(4,max-content);gap:8px;padding:8px">${T.map((t) => { const s = stateAt(t); return `<div style="background:#fff;border:1px solid #eee;border-radius:10px;padding:6px"><svg width="${W}" height="${Math.round(W*595/1341)}" viewBox="0 0 1341 595">${pieces(s).map((p) => `<path fill="#1A1A1A" d="${d(p.outline)}"/>`).join("")}</svg><div>t=${t.toFixed(2)} push ${s.push.toFixed(2)} phi ${s.phi.toFixed(2)} amp ${s.amp.toFixed(2)}</div></div>`; }).join("")}</body>`;
writeFileSync(resolve(out + ".html"), html);
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${resolve(out)}`, `--window-size=1240,${3 * (Math.round(W * 0.444) + 46) + 30}`, `file://${resolve(out + ".html")}`], { stdio: "ignore" });
console.log("wrote", out);
