// Static comparison of bar profiles at several meter heights.
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const dir = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/wf";
const H = 420;
const heights = [0.07, 0.15, 0.25, 0.35, 0.5, 0.7, 0.9, 1.1];
const variants = [
  { name: "lens .55 W68 squash", W: 68, prof: (v) => Math.cos((Math.PI * v) / 2) ** 0.55, sq: (h) => (h < 1 ? 1 + 0.6 * (1 - h) ** 3 : 1 - 0.4 * (h - 1)) },
  { name: "lens .55 W58 squash", W: 58, prof: (v) => Math.cos((Math.PI * v) / 2) ** 0.55, sq: (h) => (h < 1 ? 1 + 0.8 * (1 - h) ** 3 : 1 - 0.4 * (h - 1)) },
  { name: "pointy .8 W64", W: 64, prof: (v) => Math.cos((Math.PI * v) / 2) ** 0.8, sq: (h) => (h < 1 ? 1 + 0.7 * (1 - h) ** 3 : 1 - 0.4 * (h - 1)) },
  { name: "capsule-tip fixed taper W56", W: 56, abs: true, sq: (h) => (h < 1 ? 1 + 0.5 * (1 - h) ** 3 : 1 - 0.3 * (h - 1)) },
  { name: "superellipse a3 b.7 W56", W: 56, prof: (v) => (1 - Math.abs(v) ** 3) ** 0.7, sq: (h) => (h < 1 ? 1 + 0.7 * (1 - h) ** 3 : 1 - 0.3 * (h - 1)) },
];
function bar(cx, cy, h, W, prof, abs) {
  const half = (H * h) / 2;
  const n = 80;
  const L = [];
  const R = [];
  for (let k = 0; k <= n; k++) {
    const v = -1 + (2 * k) / n;
    let w;
    if (abs) {
      // fixed-length taper at each tip, straight-ish body
      const taper = Math.min(half, 70);
      const dist = half - Math.abs(v) * half; // distance from tip
      const u = Math.min(dist / taper, 1);
      w = (W / 2) * Math.sin((u * Math.PI) / 2) ** 0.7;
    } else w = (W / 2) * prof(v);
    L.push([cx - w, cy + v * half]);
    R.push([cx + w, cy + v * half]);
  }
  return "M" + [...L, ...R.reverse()].map((p) => p.map((q) => q.toFixed(1)).join(" ")).join("L") + "Z";
}
let body = "";
variants.forEach((vt, row) => {
  let d = "";
  heights.forEach((h, i) => {
    const sx = vt.sq(h);
    d += bar(148 + i * 149, 281.5, h, vt.W * sx, vt.prof, vt.abs);
  });
  body += `<div style="display:flex;align-items:center;gap:20px;font:12px monospace;color:#888"><svg viewBox="0 0 1341 595" width="640"><path d="${d}" fill="#1a1a1a"/></svg><svg viewBox="0 0 1341 595" width="90"><path d="${d}" fill="#1a1a1a"/></svg>${vt.name}</div>`;
});
writeFileSync(`${dir}/profiles.html`, `<!doctype html><body style="margin:10px;background:#fcfcfc">${body}</body>`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", `--screenshot=${dir}/profiles.png`, `--window-size=1000,${variants.length * 300 + 60}`, `file://${dir}/profiles.html`], { stdio: "ignore" });
