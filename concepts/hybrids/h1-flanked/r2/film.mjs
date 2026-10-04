// node film.mjs <tag>  — dense transit/beat/kick strips + index-free pop probe for refined.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import(KIT);
const OUT = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/concepts/hybrids/h1-flanked/r2/";
const tag = process.argv[2] ?? "f";
const only = process.argv[3] ?? "all";
const m = await import(pathToFileURL(OUT + "../refined.mjs").href + "?t=" + Date.now());
const spec = m.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const frameAt = (p) => target.map((t, i) => spec.transit(p, logo[i], t, i));
const beat = (t) => m.pieces(m.stateAt(t)).map((p) => p.outline);
const area = (P) => { let a = 0; for (let k = 0; k < P.length; k++) { const [x0, y0] = P[k], [x1, y1] = P[(k + 1) % P.length]; a += x0 * y1 - x1 * y0; } return Math.abs(a / 2); };
const dens = (P) => { const o = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let j = 0; j < n; j++) o.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); } return o; };
const haus = (A, B) => { const a = dens(A), b = dens(B); const h = (X, Y) => { let mx = 0; for (const p of X) { let d = Infinity; for (const q of Y) { const e = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (e < d) d = e; } if (d > mx) mx = d; } return Math.sqrt(mx); }; return Math.max(h(a, b), h(b, a)); };
const dev = (A, B) => Math.max(...A.flatMap((pc, i) => pc.map((q, k) => Math.hypot(q[0] - B[i][k][0], q[1] - B[i][k][1]))));
if (only === "all" || only === "probe") {
  console.log(`dev p0 vs logo ${dev(frameAt(0), logo).toFixed(3)}; p1 vs target ${dev(frameAt(1), target).toFixed(3)}; p.999 ${dev(frameAt(0.999), target).toFixed(2)}`);
  console.log(`beat(0) vs rest ${dev(beat(0), target).toFixed(3)}; beat(1) vs rest ${dev(beat(1), target).toFixed(3)}; beat(0.9999) vs rest ${dev(beat(0.9999), target).toFixed(3)}`);
  let N = 200, prev = frameAt(0); const sp = []; let bb = [1e9, -1e9, 1e9, -1e9];
  for (let s = 1; s <= N; s++) { const p = s / N; const cur = frameAt(p); for (let i = 0; i < 8; i++) { sp.push([haus(prev[i], cur[i]), p, i, area(cur[i])]); for (const [x, y] of cur[i]) { bb = [Math.min(bb[0], x), Math.max(bb[1], x), Math.min(bb[2], y), Math.max(bb[3], y)]; } } prev = cur; }
  sp.sort((a, b) => b[0] - a[0]);
  console.log(`transit haus/step top: ${sp.slice(0, 6).map(([h, p, i, a]) => `${h.toFixed(1)}@p${p.toFixed(3)}/pc${i}(a${a.toFixed(0)})`).join(", ")}  bounds x ${bb[0].toFixed(0)}..${bb[1].toFixed(0)} y ${bb[2].toFixed(0)}..${bb[3].toFixed(0)}`);
  const M = 300; let bp = beat(0); const bs = []; bb = [1e9, -1e9, 1e9, -1e9];
  for (let s = 1; s <= 2 * M; s++) { const t = s / M; const cur = beat(t); for (let i = 0; i < 8; i++) { bs.push([haus(bp[i], cur[i]), t, i, area(cur[i]), area(bp[i])]); for (const [x, y] of cur[i]) { bb = [Math.min(bb[0], x), Math.max(bb[1], x), Math.min(bb[2], y), Math.max(bb[3], y)]; } } bp = cur; }
  bs.sort((a, b) => b[0] - a[0]);
  console.log(`beat haus/step(1/300) top: ${bs.slice(0, 6).map(([h, t, i, a, a0]) => `${h.toFixed(1)}@t${t.toFixed(3)}/pc${i}(a${a0.toFixed(0)}->${a.toFixed(0)})`).join(", ")}  bounds x ${bb[0].toFixed(0)}..${bb[1].toFixed(0)} y ${bb[2].toFixed(0)}..${bb[3].toFixed(0)}`);
  // visible-sliver check near wraps: any wave piece with area in (1, 400) and max extent from roll
  const sl = []; for (let s = 0; s <= 600; s++) { const t = s / 300; const cur = beat(t); for (let i = 0; i < 4; i++) { const a = area(cur[i]); if (a > 0.5 && a < 300) sl.push(`${t.toFixed(3)}/pc${i}:${a.toFixed(0)}`); } }
  console.log(`wave slivers (0.5<area<300): ${sl.length} ${sl.slice(0, 12).join(" ")}`);
}
if (only === "probe") process.exit(0);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w) => `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${pieces.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("")}</svg>`;
const css = `body{margin:0;background:#FCFCFC;font:11px ui-monospace,monospace;color:#6B6B6B}.g{display:grid;gap:6px;padding:10px}.c{background:#fff;border:1px solid #eee;border-radius:8px;padding:4px;text-align:center}`;
const shoot = (name, html, w, h) => { const f = join(OUT, `${tag}-${name}.html`); writeFileSync(f, `<!doctype html><meta charset=utf-8><style>${css}</style>${html}`); execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${join(OUT, tag + "-" + name + ".png")}`, `--window-size=${w},${h}`, `file://${f}`], { stdio: "ignore" }); };
const W = 255;
const grid = (items, cap) => `<div class=g style="grid-template-columns:repeat(7,${W}px)">${items.map(([P, c]) => `<div class=c>${svg(P, W - 10)}${c}</div>`).join("")}</div>`;
const Ps = Array.from({ length: 21 }, (_, s) => s / 20);
if (only === "all" || only === "transit") shoot("transit", grid(Ps.map((p) => [frameAt(p), `p=${p.toFixed(2)}`])), 7 * (W + 6) + 20, 3 * 140 + 60);
if (only === "all" || only === "beat") shoot("beat", grid(Ps.map((t) => [beat(t), `t=${t.toFixed(2)}b`])), 7 * (W + 6) + 20, 3 * 140 + 60);
if (only === "all" || only === "kick") { const Zs = Array.from({ length: 14 }, (_, s) => 0.1 + (0.4 * s) / 13); shoot("kick", grid(Zs.map((t) => [beat(t), `t=${t.toFixed(3)}b`])), 7 * (W + 6) + 20, 2 * 140 + 40); }
console.log("rendered", tag);
