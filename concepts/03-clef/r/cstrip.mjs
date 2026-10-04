// node cstrip.mjs <module> <out.png> p0 p1 n cols
import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs"; import { resolve } from "node:path"; import { pathToFileURL } from "node:url";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , modArg, outArg, p0 = "0", p1 = "1", nf = "12", nc = "4", mono = "0"] = process.argv; const out = resolve(outArg);
const m = (await import(pathToFileURL(resolve(modArg)).href + "?c=" + Date.now())).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = m.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const cols = mono === "1" ? Array(8).fill("#1a1a1a") : ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#16a5a5", "#f032e6", "#808000"];
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const N = +nf, C = +nc, W = Math.floor(1200 / C) - 12; const cells = [];
for (let f = 0; f < N; f++) { const p = +p0 + (+p1 - +p0) * f / (N - 1); const fr = target.map((t, i) => m.transit(p, logo[i], t, i));
  cells.push(`<div style="background:#fff;border:1px solid #eee;border-radius:8px;padding:4px"><svg width="${W}" viewBox="0 0 1341 595" style="display:block">${fr.map((q, i) => `<path fill="${cols[i]}" fill-opacity="${mono === "1" ? 1 : 0.8}" d="${d(q)}"/>`).join("")}</svg><div style="font:10px monospace;color:#888">p=${p.toFixed(3)}</div></div>`); }
const legend = mono === "1" ? "" : `<div style="font:11px monospace;padding:4px 8px">${names.map((n, i) => `<span style="color:${cols[i]}">${n}:${m.pieces()[i].meta.role}</span>`).join(" · ")}</div>`;
writeFileSync(out + ".html", `<!doctype html><body style="margin:0;background:#FCFCFC">${legend}<div style="padding:8px;display:grid;grid-template-columns:repeat(${C},1fr);gap:6px;width:1200px">${cells.join("")}</div>`);
const rowH = Math.round(W * 595 / 1341) + 30;
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${out}`, `--window-size=1220,${Math.ceil(N / C) * (rowH + 6) + 50}`, `file://${out}.html`], { stdio: "ignore" });
