// node tools/film.mjs <module> <outPrefix> [what=all|transit|beat|kick|still|zoom] [zoom: x0 y0 x1 y1 kind(t|b|rest) value]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import(pathToFileURL(KIT).href);
const [, , modPath, outP, what = "all", ...zr] = process.argv;
const mod = await import(pathToFileURL(resolve(modPath)).href + "?t=" + Date.now());
const spec = mod.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const frameAt = (p) => target.map((t, i) => spec.transit(p, logo[i], t, i));
const beat = (b) => spec.build(mod.stateAt(b * 0.5)).map((p) => p.outline);
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const svg = (pieces, w, fg = "#1A1A1A", vb = "0 0 1341 595", h = Math.round((w * 595) / 1341), outline = false) =>
  `<svg width="${w}" height="${h}" viewBox="${vb}" style="display:block;overflow:visible">${pieces.map((p) => `<path fill="${fg}" d="${d(p)}"/>`).join("")}${
    outline ? pieces.map((p, i) => `<path fill="none" stroke="hsl(${i * 45},90%,45%)" stroke-width="${outline}" d="${d(p)}"/>`).join("") : ""
  }</svg>`;
const css = `body{margin:0;background:#FCFCFC;font:11px ui-monospace,monospace;color:#6B6B6B}.g{display:grid;gap:6px;padding:10px}.c{background:#fff;border:1px solid #eee;border-radius:8px;padding:4px;text-align:center}`;
const shoot = (name, html, w, h) => {
  const f = `${outP}-${name}.html`;
  writeFileSync(f, `<!doctype html><meta charset=utf-8><style>${css}</style>${html}`);
  execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${outP}-${name}.png`, `--window-size=${w},${h + 100}`, `file://${resolve(f)}`], { stdio: "ignore" });
};
const W = 255;
const grid = (frames, labels, cols = 7, w = W) =>
  `<div class=g style="grid-template-columns:repeat(${cols},${w}px)">${frames.map((f, k) => `<div class=c>${svg(f, w - 10)}${labels[k]}</div>`).join("")}</div>`;
if (what === "all" || what === "transit") {
  const Ps = Array.from({ length: 21 }, (_, s) => s / 20);
  shoot("transit", grid(Ps.map(frameAt), Ps.map((p) => `p=${p.toFixed(2)}`)), 7 * (W + 6) + 20, 3 * 140 + 40);
}
if (what === "all" || what === "beat") {
  const Ts = Array.from({ length: 21 }, (_, s) => s / 20);
  shoot("beat", grid(Ts.map(beat), Ts.map((t) => `t=${t.toFixed(2)}b`)), 7 * (W + 6) + 20, 3 * 140 + 40);
}
if (what === "all" || what === "kick") {
  const Zs = Array.from({ length: 14 }, (_, s) => (0.5 * s) / 13);
  shoot("kick", grid(Zs.map(beat), Zs.map((t) => `t=${t.toFixed(3)}b`)), 7 * (W + 6) + 20, 2 * 140 + 40);
}
if (what === "all" || what === "still") {
  const rest = spec.pieces().map((p) => align(logo[0], resampleClosed(p.outline))).map((x, i) => align(logo[i], x));
  shoot(
    "still",
    `<div style="display:flex;gap:30px;align-items:center;padding:20px;background:#FCFCFC">${svg(rest, 640)}<div style="display:flex;flex-direction:column;gap:20px">${svg(rest, 90)}${svg(rest, 54)}<div style="background:#050a05;padding:10px">${svg(rest, 90, "#85FF89")}</div></div></div>`,
    900,
    340
  );
}
if (what === "zoom") {
  const [x0, y0, x1, y1, kind = "rest", val = "0"] = zr;
  const fr = kind === "t" ? frameAt(+val) : kind === "b" ? beat(+val) : spec.pieces().map((p) => p.outline);
  const w = x1 - x0;
  const h = y1 - y0;
  const WW = 900;
  const HH = Math.round((WW * h) / w);
  shoot(`zoom-${kind}${val}`, svg(fr, WW, "#1A1A1A", `${x0} ${y0} ${w} ${h}`, HH, (w / WW) * 1.2), WW, HH);
}
console.log("ok");
