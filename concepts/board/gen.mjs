#!/usr/bin/env node
// Builds board.html (+ vector assets) for the Bass concept board, then renders board.png.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/concepts";
const OUT = join(ROOT, "board");
const ASSETS = join(OUT, "assets");
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
mkdirSync(ASSETS, { recursive: true });

const { logoPaths, flattenPath } = await import(pathToFileURL(KIT).href);

const L = ["read", "craft", "motion"];
const LENS = { read: "Instant read", craft: "Brand & craft", motion: "Motion & morph" };

const items = [
  { rank: 1, id: "02-perspective", dir: "refined", finalist: true, title: "Subwoofer in 3/4 perspective", s: [6, 7, 7], mean: 6.7,
    one: "A subwoofer turned three-quarters to the left, cone sunk to an off-centre dust cap and magnet behind, firing two waves of air: it reads as a speaker even when frozen, and on the beat the cone punches out and blasts the air away." },
  { rank: 2, id: "01-driver", dir: "refined", finalist: true, title: "Driver, evolved", s: [8, 5, 6.5], mean: 6.5,
    one: "A subwoofer front plate: a machined rounded-square frame with four corner screws around a lit speaker cone. Even frozen at 90px it reads as “speaker”, not “target”." },
  { rank: 3, id: "03-clef", dir: "refined", finalist: true, title: "Brush bass clef", s: [9, 6.5, 3], mean: 6.2,
    one: "The logo’s crescents swirl together into a bold brush-stroke bass clef. On every kick it breaks open into crescents for a beat and snaps back together." },
  { rank: 4, id: "06-air", dir: "final", title: "Air push", s: [7, 4.5, 6.5], mean: 6.0,
    one: "A woofer seen from the side, a big magnet behind a heavy cone, pushing a wall of thick sound waves that are packed tight against the cone and spread out as they travel." },
  { rank: 5, id: "05-808", dir: "final", title: "808 sub-wave", s: [3, 6, 7.5], mean: 5.5,
    one: "The logo’s crescents turn on their side and become one huge, slow sine wave, the lowest note there is, which pumps, flips and stretches out like an 808 kick." },
  { rank: 6, id: "07-kick", dir: "final", title: "Kick drum", s: [5, 4, 6], mean: 5.0,
    one: "The logo folds into a kick drum seen at an angle, with a felt beater behind it, spurs underneath and two boom waves leaving the front head. On hold, the beater slams the drum and the drum jumps." },
  { rank: 7, id: "04-strings", dir: "final", title: "Ringing E: vibrating bass strings", s: [3, 3.5, 7], mean: 4.5,
    one: "Four bass strings, thickest at the bottom. The fat low E string has just been plucked and rings as a blur of nested arcs, while the three thinner strings above stay still." },
  { rank: 8, id: "08-knob", dir: "final", title: "Bass boost knob", s: [4, 4.5, 4.5], mean: 4.3,
    one: "A solid bass knob cranked past max. The crescent meter around it swells as it climbs and then spills over into the logo’s own ))) waves." },
];
const baseline = { id: "00-current", dir: "", title: "Ring and dot", s: [2, 2.5, 3.5], mean: (2 + 2.5 + 3.5) / 3,
  one: "The shape in the morph today. Frozen, it reads as a target: the bullseye problem every new concept had to beat." };

// ---- vector assets from each concept's frame data (same points the stills were drawn from)
const bboxOf = (polys) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of polys) for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
};
const PAD = 4;
function writeSvg(name, bodyPaths, bb) {
  const vb = `${(bb.x0 - PAD).toFixed(1)} ${(bb.y0 - PAD).toFixed(1)} ${(bb.w + 2 * PAD).toFixed(1)} ${(bb.h + 2 * PAD).toFixed(1)}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${(bb.w + 2 * PAD).toFixed(1)}" height="${(bb.h + 2 * PAD).toFixed(1)}">${bodyPaths}</svg>`;
  const file = join(ASSETS, `${name}.svg`);
  writeFileSync(file, svg);
  return { file: "file://" + file, w: bb.w + 2 * PAD, h: bb.h + 2 * PAD };
}
const dPoly = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";

function conceptAsset(it) {
  const frames = JSON.parse(readFileSync(join(ROOT, it.id, it.dir, "frames.json"), "utf8"));
  const bb = bboxOf(frames.target);
  return writeSvg(it.id, frames.target.map((p) => `<path fill="#1A1A1A" d="${dPoly(p)}"/>`).join(""), bb);
}
for (const it of [...items, baseline]) it.asset = conceptAsset(it);
const logoD = logoPaths();
const logo = writeSvg("logo", logoD.map((d) => `<path fill="#1A1A1A" d="${d}"/>`).join(""), bboxOf(logoD.map(flattenPath)));

// ---- html helpers
const NAV = 90 / 1341; // navbar: the whole 1341-unit logo viewBox is 90 CSS px wide
const fit = (a, W, H) => { const k = Math.min(W / a.w, H / a.h); return `width="${(a.w * k).toFixed(1)}" height="${(a.h * k).toFixed(1)}"`; };
const navImg = (a, cls = "") => `<img class="${cls}" src="${a.file}" width="${(a.w * NAV).toFixed(1)}" height="${(a.h * NAV).toFixed(1)}" alt="">`;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const pad2 = (n) => String(n).padStart(2, "0");
const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);

const scores = (it) => `<div class="scores">${it.s
  .map((v, k) => `<div class="row"><span class="l">${esc(LENS[L[k]])}</span><span class="bar"><i style="width:${v * 10}%"></i></span><span class="v">${fmt(v)}</span></div>`)
  .join("")}</div>`;
const nav = (it, short = false) => `<div class="nav">${navImg(it.asset)}<span class="cap">${short ? "90px" : "90px · navbar"}</span><span class="sp"></span>${navImg(logo, "lg")}<span class="cap">logo</span></div>`;
const mean = (it) => `<div class="mean"><b>${fmt(it.mean)}</b><span>mean</span></div>`;

const finCard = (it) => `<article class="card fin">
  <div class="top"><span class="rank">${pad2(it.rank)}</span><span class="pill">Finalist · refined</span>${mean(it)}</div>
  <div class="stage"><img src="${it.asset.file}" ${fit(it.asset, 300, 196)} alt=""></div>
  ${nav(it)}
  <h3>${esc(it.title)}</h3>
  <p class="one">${esc(it.one)}</p>
  ${scores(it)}
</article>`;

const cmpCard = (it, cur = false) => `<article class="card cmp${cur ? " cur" : ""}">
  <div class="media">
    <div class="stage"><img src="${it.asset.file}" ${fit(it.asset, 220, 120)} alt=""></div>
    ${nav(it, true)}
  </div>
  <div class="body">
    <div class="top">${cur ? `<span class="pill">Current</span>` : `<span class="rank">${pad2(it.rank)}</span>`}${mean(it)}</div>
    <h3>${esc(it.title)}</h3>
    <p class="one">${esc(it.one)}</p>
    ${scores(it)}
  </div>
</article>`;

const css = `
@font-face{font-family:"Geist";src:url("file://${ASSETS}/geist-latin.woff2") format("woff2");font-weight:100 900;font-display:block}
@font-face{font-family:"Geist Mono";src:url("file://${ASSETS}/geist-mono-latin.woff2") format("woff2");font-weight:100 900;font-display:block}
:root{--bg:#FCFCFC;--surface:#FFFFFF;--ink:#1A1A1A;--ink2:#6B6B6B;--muted:#ABABAB;--line:rgba(0,0,0,.06);--line2:rgba(0,0,0,.10);--stage:#F7F7F7;
  --sans:"Geist",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;--mono:"Geist Mono",ui-monospace,SFMono-Regular,Menlo,monospace}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:var(--bg)}
body{width:1600px;font-family:var(--sans);color:var(--ink);-webkit-font-smoothing:antialiased;font-weight:400;
  background-image:linear-gradient(rgba(0,0,0,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.035) 1px,transparent 1px);background-size:80px 80px;background-position:-1px -1px}
.page{padding:88px 80px 72px}
.head{display:grid;grid-template-columns:1fr 470px;gap:64px;align-items:end;margin-bottom:72px}
.eyebrow{font:500 12px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--ink2);margin-bottom:22px}
h1{font-weight:500;font-size:48px;line-height:1.05;letter-spacing:-.03em}
.sub{margin-top:16px;font-size:17px;line-height:1.55;color:var(--ink2);max-width:720px;text-wrap:pretty}
.legend{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:18px 22px;display:grid;gap:10px;box-shadow:0 1px 2px rgba(0,0,0,.03)}
.legend div{display:grid;grid-template-columns:118px 1fr;gap:12px;font-size:13px;line-height:1.45}
.legend dt{font-weight:500}
.legend dd{color:var(--ink2)}
.sec{display:flex;align-items:center;gap:14px;margin:0 0 20px}
.sec-t{font-weight:500;font-size:15px;letter-spacing:-.005em}
.sec-n{font:12px/1 var(--mono);color:var(--muted)}
.sec .rule{flex:1;height:1px;background:var(--line2)}
.card{background:var(--surface);border:1px solid var(--line);border-radius:24px;box-shadow:0 1px 2px rgba(0,0,0,.03)}
.top{display:flex;align-items:center;gap:10px}
.rank{font:500 13px/1 var(--mono);letter-spacing:.02em}
.pill{font-size:12px;line-height:1;color:var(--ink2);border:1px solid var(--line2);border-radius:999px;padding:6px 11px}
.mean{margin-left:auto;display:flex;align-items:baseline;gap:6px}
.mean b{font-weight:500;font-size:28px;line-height:1;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.mean span{font:11px/1 var(--mono);color:var(--muted);letter-spacing:.02em}
.stage{background:var(--stage);border-radius:16px;display:flex;align-items:center;justify-content:center}
.stage img{display:block}
.nav{height:56px;border:1px solid var(--line);border-radius:14px;display:flex;align-items:center;padding:0 16px;gap:12px;background:var(--surface)}
.nav img{display:block;flex:none}
.nav .sp{flex:1}
.nav .lg{opacity:.85}
.cap{font:11px/1 var(--mono);color:var(--muted);white-space:nowrap}
h3{font-weight:500;letter-spacing:-.015em}
.one{color:var(--ink2);text-wrap:pretty}
.scores{display:grid;gap:9px;border-top:1px solid var(--line)}
.row{display:grid;grid-template-columns:104px 1fr 30px;align-items:center;gap:14px;font-size:13px;line-height:1.3}
.row .l{color:var(--ink2);white-space:nowrap}
.bar{height:4px;border-radius:999px;background:rgba(0,0,0,.06);overflow:hidden}
.bar i{display:block;height:100%;background:var(--ink);border-radius:999px}
.row .v{text-align:right;font-variant-numeric:tabular-nums}

.fin-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-bottom:64px}
.fin{padding:24px;display:flex;flex-direction:column}
.fin .top{margin-bottom:18px}
.fin .stage{height:272px}
.fin .nav{margin-top:10px}
.fin h3{font-size:21px;line-height:1.25;margin-top:24px}
.fin .one{font-size:14.5px;line-height:1.6;margin-top:8px;margin-bottom:22px}
.fin .scores{margin-top:auto;padding-top:18px}

.more-grid{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.cmp{padding:20px;display:grid;grid-template-columns:284px 1fr;gap:28px}
.media{display:flex;flex-direction:column;gap:10px}
.cmp .stage{height:164px}
.cmp .nav{padding:0 14px;gap:10px}
.cmp .body{display:flex;flex-direction:column;padding:4px 4px 2px 0}
.cmp .top{margin-bottom:12px}
.cmp .mean b{font-size:22px}
.cmp h3{font-size:18px;line-height:1.3}
.cmp .one{font-size:13.5px;line-height:1.6;margin-top:6px;margin-bottom:16px}
.cmp .scores{margin-top:auto;padding-top:14px;gap:8px}

.cur{background:transparent;border:1px dashed rgba(0,0,0,.14);box-shadow:none}
.cur .stage{background:rgba(0,0,0,.025)}
.cur .nav{background:transparent}
.cur .stage img,.cur .nav img:first-child{opacity:.45}
.cur h3,.cur .mean b,.cur .row .v{color:var(--ink2)}
.cur .bar i{background:var(--muted)}

.foot{margin-top:56px;padding-top:20px;border-top:1px solid var(--line2);display:flex;justify-content:space-between;gap:48px;font-size:12.5px;line-height:1.6;color:var(--ink2)}
.foot p{max-width:980px;text-wrap:pretty}
.foot .r{font:11px/1.6 var(--mono);color:var(--muted);white-space:nowrap}
`;

const fins = items.filter((i) => i.finalist);
const rest = items.filter((i) => !i.finalist);

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=1600">
<title>Bass concept board</title>
<style>${css}</style></head>
<body><main class="page">
<header class="head">
  <div>
    <div class="eyebrow">VCEEZY · Logo morph · Bass</div>
    <h1>Bass — concept board</h1>
    <p class="sub">Eight candidate shapes for the BASS morph, ranked by the mean of three judging lenses. The top three were refined.</p>
  </div>
  <dl class="legend">
    <div><dt>Instant read</dt><dd>Says “bass” frozen, at 640px and 90px, with no label and no bullseye</dd></div>
    <div><dt>Brand &amp; craft</dt><dd>Fit with the VCEEZY mark and quality of finish</dd></div>
    <div><dt>Motion &amp; morph</dt><dd>Clean logo → shape transit, and a hold loop only bass could do</dd></div>
  </dl>
</header>

<div class="sec"><span class="sec-t">Finalists</span><span class="sec-n">03 · refined</span><span class="rule"></span></div>
<section class="fin-grid">${fins.map(finCard).join("")}</section>

<div class="sec"><span class="sec-t">Also explored</span><span class="sec-n">05 + current</span><span class="rule"></span></div>
<section class="more-grid">${rest.map((i) => cmpCard(i)).join("")}${cmpCard(baseline, true)}</section>

<footer class="foot">
  <p>Motion scores assume each hold loop is driven parametrically in the runtime’s point() hook. Naive point-lerp between poses breaks most loops: 01’s surround collapses into spikes, 04’s lens fills solid, 05’s flip goes flat. Navbar strips are at true scale, with the logo 90px wide.</p>
  <span class="r">Scores out of 10 · mean of three lenses</span>
</footer>
</main>
<script>addEventListener("load",()=>{document.body.setAttribute("data-h",Math.ceil(document.documentElement.scrollHeight))})</script>
</body></html>`;

const htmlFile = join(OUT, "board.html");
writeFileSync(htmlFile, html);

// ---- render: measure height, then screenshot at 2x
const W = 1600;
const dom = execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=3000", `--window-size=${W},1200`, "--dump-dom", `file://${htmlFile}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const H = Number((dom.match(/data-h="(\d+)"/) || [])[1]) || 2400;
const png = join(OUT, "board.png");
execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2", "--virtual-time-budget=3000", `--screenshot=${png}`, `--window-size=${W},${H + 240}`, `file://${htmlFile}`], { stdio: "ignore" });
execFileSync("convert", [png, "-crop", `${W * 2}x${H * 2}+0+0`, "+repage", png]);
console.log(JSON.stringify({ html: htmlFile, png, W, H }));
