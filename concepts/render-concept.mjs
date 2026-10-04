#!/usr/bin/env node
/**
 * Concept renderer for logo-morph target ideas. Draws a concept the way the
 * real engine would build it (8 pieces, resampled to 128 points, aligned to
 * the logo crescents), so every concept is directly implementable.
 *
 *   node render-concept.mjs <concept.mjs> <outDir> [--title "Name"]
 *
 * A concept module default-exports EITHER a function returning 8 pieces
 * (exactly like scripts/icons/morphs/*.mjs) OR an object:
 *   {
 *     pieces: () => Piece[8],            // the held shape
 *     poses?: () => ({label, pieces}[]), // 2–5 keyframes of the hold motion
 *     transit?: (p, logoPiece, targetPiece, i) => [x,y][] // optional custom in-between (default: straight lerp)
 *   }
 * Piece = { outline: [x,y][] closed, origin: [x,y], meta?: {} }, in logo piece
 * order [L0, R0, L1, R1, L2, R2, L3, R3] (0/1 = outermost logo pair).
 * Coordinates: logo space, viewBox 0 0 1341 595, centre (667, 281.5).
 *
 * Writes to outDir: still.png (640px wide), still-90.png (navbar size, on a
 * navbar-like strip), transit.png (logo → shape, 7 frames), poses.png (if
 * poses), dark.png (terminal palette), sheet.png (all of the above), and
 * frames.json (the aligned point data).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";

const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const { resampleClosed, align, flattenPath, logoPaths } = await import(pathToFileURL(KIT).href);

const [, , conceptPath, outArg, ...rest] = process.argv;
if (!conceptPath || !outArg) {
  console.error("usage: node render-concept.mjs <concept.mjs> <outDir> [--title Name]");
  process.exit(1);
}
const ti = rest.indexOf("--title");
const title = ti === -1 ? conceptPath.split("/").pop().replace(/\.mjs$/, "") : rest[ti + 1];
const out = resolve(outArg);
mkdirSync(out, { recursive: true });

const mod = (await import(pathToFileURL(resolve(conceptPath)).href + `?t=${Date.now()}`)).default;
const spec = typeof mod === "function" ? { pieces: mod } : mod;

const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const build = (pieces) => {
  if (!Array.isArray(pieces) || pieces.length !== 8) throw new Error("concept must return exactly 8 pieces");
  return pieces.map((p, i) => {
    if (!p?.outline?.length) throw new Error(`piece ${i} has no outline`);
    return align(logo[i], resampleClosed(p.outline));
  });
};
const target = build(spec.pieces());
const poses = spec.poses ? spec.poses().map((ps) => ({ label: ps.label, pts: build(ps.pieces) })) : [];

const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const lerp = (a, b, p) => a.map(([x, y], k) => [x + (b[k][0] - x) * p, y + (b[k][1] - y) * p]);
const frameAt = (p) => target.map((t, i) => (spec.transit ? spec.transit(p, logo[i], t, i) : lerp(logo[i], t, p)));
const svg = (pieces, w, fg = "#1A1A1A") =>
  `<svg width="${w}" height="${Math.round((w * 595) / 1341)}" viewBox="0 0 1341 595" style="display:block;overflow:visible">${pieces
    .map((p) => `<path fill="${fg}" d="${d(p)}"/>`)
    .join("")}</svg>`;

const css = `body{margin:0;background:#FCFCFC;font:500 13px/1.4 ui-sans-serif,system-ui;color:#1A1A1A}
.cell{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:16px;padding:14px;display:flex;flex-direction:column;align-items:center;gap:8px}
.cap{font:11px ui-monospace,monospace;color:#6B6B6B}`;

function shoot(name, html, w, h) {
  const file = join(out, `${name}.html`);
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style>${html}`);
  execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${join(out, name + ".png")}`, `--window-size=${w},${h}`, `file://${file}`], { stdio: "ignore" });
}

const P = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1];
shoot("still", `<div style="padding:40px 60px">${svg(target, 640)}</div>`, 760, 370);
shoot(
  "still-90",
  `<div style="padding:18px 24px;background:#FCFCFC;border-bottom:1px solid rgba(0,0,0,.1);display:flex;gap:28px;align-items:center">${svg(target, 90)}<span class="cap">90px · navbar</span>${svg(logo, 90)}<span class="cap">logo for scale</span></div>`,
  420,
  80
);
shoot(
  "transit",
  `<div style="padding:16px;display:flex;gap:10px">${P.map((p) => `<div class="cell">${svg(frameAt(p), 150)}<span class="cap">p=${p}</span></div>`).join("")}</div>`,
  1240,
  150
);
if (poses.length)
  shoot(
    "poses",
    `<div style="padding:16px;display:flex;gap:10px">${poses.map((ps) => `<div class="cell">${svg(ps.pts, 220)}<span class="cap">${ps.label}</span></div>`).join("")}</div>`,
    Math.max(400, poses.length * 252 + 32),
    170
  );
shoot("dark", `<div style="padding:30px 40px;background:#050a05">${svg(target, 360, "#85FF89")}</div>`, 440, 220);

const sheetW = 1240;
shoot(
  "sheet",
  `<div style="padding:24px;display:flex;flex-direction:column;gap:14px;width:${sheetW - 48}px">
  <div style="font-size:20px;letter-spacing:-.01em">${title}</div>
  <div style="display:flex;gap:14px;align-items:stretch">
    <div class="cell" style="flex:1">${svg(target, 640)}<span class="cap">held · 640px</span></div>
    <div style="display:flex;flex-direction:column;gap:14px;width:420px">
      <div class="cell" style="background:#050a05;border-color:#050a05">${svg(target, 300, "#85FF89")}<span class="cap" style="color:#85FF89aa">terminal</span></div>
      <div class="cell" style="flex-direction:row;justify-content:center;gap:22px">${svg(target, 90)}<span class="cap">90px</span>${svg(logo, 90)}<span class="cap">logo</span></div>
    </div>
  </div>
  <div class="cap">logo → shape</div>
  <div style="display:flex;gap:10px">${P.map((p) => `<div class="cell">${svg(frameAt(p), 128)}<span class="cap">p=${p}</span></div>`).join("")}</div>
  ${poses.length ? `<div class="cap">hold motion keyframes</div><div style="display:flex;gap:10px;flex-wrap:wrap">${poses.map((ps) => `<div class="cell">${svg(ps.pts, 200)}<span class="cap">${ps.label}</span></div>`).join("")}</div>` : ""}
</div>`,
  sheetW,
  poses.length ? 880 : 640
);

writeFileSync(join(out, "frames.json"), JSON.stringify({ title, target, poses: poses.map((p) => ({ label: p.label })) }));
console.log(`rendered ${title} → ${out}/sheet.png`);
