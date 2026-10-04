#!/usr/bin/env node
// Builds board.html (+ vector assets) for the Bass HYBRIDS board, then renders board.png.
// Adapted from ../../board/gen.mjs (round-1 board): same tokens, same card system, same vector pipeline.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/concepts";
const OUT = join(ROOT, "hybrids", "board");
const ASSETS = join(OUT, "assets");
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
mkdirSync(ASSETS, { recursive: true });
for (const f of ["geist-latin.woff2", "geist-mono-latin.woff2"]) copyFileSync(join(ROOT, "board", "assets", f), join(ASSETS, f));

const { logoPaths, flattenPath } = await import(pathToFileURL(KIT).href);

const LENS = ["Instant read", "Brand & craft", "Motion & morph"];

// ---- data ------------------------------------------------------------------
// Round-1 finalists, re-scored by the same judges as the hybrids.
const r1 = [
  { id: "02-perspective", dir: "refined", title: "Subwoofer in 3/4 perspective", short: "Subwoofer 3/4", s: [6, 7, 6.5], mean: 6.5, was: 6.7 },
  { id: "03-clef", dir: "refined", title: "Brush bass clef", short: "Brush bass clef", s: [9, 6.5, 3.5], mean: 6.3, was: 6.2 },
  { id: "01-driver", dir: "refined", title: "Driver, evolved", short: "Driver", s: [7.5, 4.5, 5.5], mean: 5.8, was: 6.5 },
];
const extraSrc = { id: "05-808", dir: "final", short: "808 sub-wave" }; // round-1 also-ran, used by h5
const SRC = Object.fromEntries([...r1, extraSrc].map((x) => [x.id, x]));
const BEST_R1 = Math.max(...r1.map((x) => x.mean));
const BEST_LENS = [0, 1, 2].map((k) => Math.max(...r1.map((x) => x.s[k])));

const hybrids = [
  { rank: 1, id: "h4-clef-of-crescents", dir: "refined", title: "Clef built from the logo’s crescents", s: [8.5, 7, 7], mean: 7.5,
    one: "A brush bass clef assembled from logo pieces: a solid teardrop head, one big logo crescent for the curl, a thinner nested crescent inside it, and two solid dots. On every kick the curl swings out like a cone, the logo’s “)))” bursts out of its belly, and the dots are fired off and pulled back.",
    src: [
      ["03-clef", "the glyph, its calligraphic brush path and the transit engine"],
      ["02-perspective", "the logo’s arcs regrouped: the curl swings like a cone and a hidden crescent fires on the kick"],
      ["01-driver", "only its lesson: no box, so it still reads at 90px"],
    ] },
  { rank: 2, id: "h1-flanked", dir: "refined", title: "Speaker flanked by the logo’s waves", s: [6.5, 6.5, 7.5], mean: 6.8,
    one: "((◉)): a front-on round woofer (machined basket with 4 screw lugs, a roll lit from one side, a dust cap) flanked by two of the logo’s brush crescents per side, which fire outward as shockwaves on every kick.",
    src: [
      ["02-perspective", "the logo’s arcs stay arcs and become the air it fires; clean in-place transit"],
      ["01-driver", "real hardware: screw lugs on a round basket, the lit surround, polar-morph transit"],
      ["03-clef", "the brush finish: fat bellies and needle tips on every crescent"],
    ] },
  { rank: 3, id: "h3-clef-speaker", dir: "refined", title: "Clef that is a speaker", s: [7.5, 6, 6.5], mean: 6.7,
    one: "A brush bass clef whose ball is a speaker (a surround ring with a dust cap sunk into it, the cone showing as one white “)”) and whose colon fuses into a single “)” shockwave on every kick, then snaps back.",
    src: [
      ["03-clef", "the glyph, curl, calligraphic width and logo-taper tail, nearly as-is"],
      ["01-driver", "surround + dust cap as the ball; the cone pump drives the hold"],
      ["02-perspective", "the off-centre cap as depth cue; its air front becomes the colon’s shockwave"],
    ] },
  { rank: 4, id: "h2-perspective-plate", dir: "final", title: "3/4 subwoofer with a machined frame", s: [7.5, 4.5, 5.5], mean: 5.8,
    one: "A squircle subwoofer plate turned 44° to the right: its side wall is a logo crescent parted from a seamless machined rim by a hairline, with four corner screws, a recessed cone lune with a dust cap, and two pressure fronts firing out of the front.",
    src: [
      ["02-perspective", "one 3D model, the heavy cone wall, outward pressure fronts, 3D-turn transit"],
      ["01-driver", "the machined frame and corner screws, now in 3/4 with real thickness"],
    ] },
  { rank: 5, id: "h5-sub-808", dir: "final", title: "Subwoofer firing an 808 wave", s: [5.5, 4, 6.5], mean: 5.3,
    one: "The 3/4 brush subwoofer fires one giant pure-sine 808 wave: a single tapered stroke, pointed at both ends, that swells outward and stretches its wavelength as the pitch glides down.",
    src: [
      ["02-perspective", "the whole woofer, its kick parameters and 3D-turn transit"],
      ["05-808", "one huge slow sine with pitch glide, replacing the air arcs"],
    ] },
  { rank: 6, id: "h6-plate-unboxed", dir: "final", title: "Front plate, unboxed", s: [4, 4.5, 5], mean: 4.5,
    one: "A round driver whose basket is four of the logo’s own tapered crescents, bolted with four screws at the diagonals where the old plate’s corners were, around a fat brush-stroke surround (an ensō) and a solid dust cap. No box: the screws alone imply the plate.",
    src: [
      ["01-driver", "screws + surround + cap readability, without the box"],
      ["02-perspective", "the logo’s arcs become the speaker and fire waves"],
      ["03-clef", "one confident brush gesture: the ensō surround"],
    ] },
];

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
function conceptAsset(path, name) {
  const frames = JSON.parse(readFileSync(join(path, "frames.json"), "utf8"));
  return writeSvg(name, frames.target.map((p) => `<path fill="#1A1A1A" d="${dPoly(p)}"/>`).join(""), bboxOf(frames.target));
}
for (const it of hybrids) it.asset = conceptAsset(join(ROOT, "hybrids", it.id, it.dir), it.id);
for (const it of [...r1, extraSrc]) it.asset = conceptAsset(join(ROOT, it.id, it.dir), it.id);
const logoD = logoPaths();
const logo = writeSvg("logo", logoD.map((d) => `<path fill="#1A1A1A" d="${d}"/>`).join(""), bboxOf(logoD.map(flattenPath)));

// ---- html helpers
const NAV = 90 / 1341; // navbar: the whole 1341-unit logo viewBox is 90 CSS px wide
const fit = (a, W, H) => { const k = Math.min(W / a.w, H / a.h); return `width="${(a.w * k).toFixed(1)}" height="${(a.h * k).toFixed(1)}"`; };
const navImg = (a, cls = "") => `<img class="${cls}" src="${a.file}" width="${(a.w * NAV).toFixed(1)}" height="${(a.h * NAV).toFixed(1)}" alt="">`;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const pad2 = (n) => String(n).padStart(2, "0");
const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);
const delta = (m) => { const d = Math.round((m - BEST_R1) * 10) / 10; return `${d > 0 ? "+" : d < 0 ? "−" : "±"}${Math.abs(d).toFixed(1)}`; };

const scores = (it, ticks = true) => `<div class="scores">${it.s
  .map((v, k) => `<div class="row"><span class="l">${esc(LENS[k])}</span><span class="bar"><i style="width:${v * 10}%"></i>${ticks ? `<b style="left:${BEST_LENS[k] * 10}%"></b>` : ""}</span><span class="v">${fmt(v)}</span></div>`)
  .join("")}</div>`;
const nav = (it, short = false) => `<div class="nav">${navImg(it.asset)}<span class="cap">${short ? "90px" : "90px · navbar"}</span><span class="sp"></span>${navImg(logo, "lg")}<span class="cap">logo</span></div>`;
const mean = (it) => `<div class="mean"><b>${fmt(it.mean)}</b><span>mean</span></div>`;
const dpill = (it) => `<span class="pill d${it.mean > BEST_R1 ? " up" : ""}">${delta(it.mean)} vs best R1</span>`;
const srcIcon = (id) => { const a = SRC[id].asset; return `<span class="si"><img src="${a.file}" ${fit(a, 26, 15)} alt=""></span>`; };
const combines = (it) => `<div class="comb"><div class="comb-h">Combines</div>${it.src
  .map(([id, what]) => `<div class="src">${srcIcon(id)}<p><span class="sn">${esc(SRC[id].short)}</span><span class="dash"> — </span><span class="sw">${esc(what)}</span></p></div>`)
  .join("")}</div>`;

const topCard = (it) => `<article class="card fin">
  <div class="top"><span class="rank">${pad2(it.rank)}</span><span class="pill">Hybrid · refined</span>${dpill(it)}${mean(it)}</div>
  <div class="stage"><img src="${it.asset.file}" ${fit(it.asset, 330, 224)} alt=""></div>
  ${nav(it)}
  <h3>${esc(it.title)}</h3>
  <p class="one">${esc(it.one)}</p>
  ${combines(it)}
  ${scores(it)}
</article>`;

const midCard = (it) => `<article class="card mid">
  <div class="top"><span class="rank">${pad2(it.rank)}</span>${dpill(it)}${mean(it)}</div>
  <div class="stage"><img src="${it.asset.file}" ${fit(it.asset, 260, 132)} alt=""></div>
  ${nav(it, true)}
  <h3>${esc(it.title)}</h3>
  <p class="one">${esc(it.one)}</p>
  ${combines(it)}
  ${scores(it)}
</article>`;

const r1Card = (it) => `<article class="card cmp r1">
  <div class="media">
    <div class="stage"><img src="${it.asset.file}" ${fit(it.asset, 150, 92)} alt=""></div>
    <div class="nav">${navImg(it.asset)}<span class="cap">90px · navbar</span></div>
  </div>
  <div class="body">
    <div class="top"><span class="pill">Round 1</span>${mean(it)}</div>
    <h3>${esc(it.title)}</h3>
    <p class="was">Re-scored · was ${fmt(it.was)}</p>
    ${scores(it, false)}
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
.legend .tk{border-top:1px solid var(--line);padding-top:10px;margin-top:2px;align-items:center}
.legend .tk dt{display:flex;align-items:center}
.legend .tk .bar{width:84px}
.sec{display:flex;align-items:center;gap:14px;margin:0 0 20px}
.sec-t{font-weight:500;font-size:15px;letter-spacing:-.005em}
.sec-n{font:12px/1 var(--mono);color:var(--muted)}
.sec .rule{flex:1;height:1px;background:var(--line2)}
.card{background:var(--surface);border:1px solid var(--line);border-radius:24px;box-shadow:0 1px 2px rgba(0,0,0,.03)}
.top{display:flex;align-items:center;gap:10px}
.rank{font:500 13px/1 var(--mono);letter-spacing:.02em}
.pill{font-size:12px;line-height:1;color:var(--ink2);border:1px solid var(--line2);border-radius:999px;padding:6px 11px;white-space:nowrap}
.pill.d{font-family:var(--mono);font-size:11px;letter-spacing:.01em;color:var(--muted);border-style:dashed}
.pill.d.up{color:var(--ink);border-style:solid;border-color:rgba(0,0,0,.18)}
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
.comb{border-top:1px solid var(--line);display:grid}
.comb-h{font:500 11px/1 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.src{display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:start}
.si{height:22px;border-radius:7px;background:var(--stage);display:flex;align-items:center;justify-content:center}
.si img{display:block}
.src p{line-height:1.5;text-wrap:pretty}
.sn{font-weight:500;color:var(--ink)}
.sw{color:var(--ink2)}
.dash{color:var(--muted)}
.scores{display:grid;gap:9px;border-top:1px solid var(--line)}
.row{display:grid;grid-template-columns:104px 1fr 30px;align-items:center;gap:14px;font-size:13px;line-height:1.3}
.row .l{color:var(--ink2);white-space:nowrap}
.bar{position:relative;height:4px;border-radius:999px;background:rgba(0,0,0,.06)}
.bar i{display:block;height:100%;background:var(--ink);border-radius:999px}
.bar b{position:absolute;top:-4px;width:2px;height:12px;margin-left:-1px;border-radius:1px;background:var(--muted);box-shadow:0 0 0 1px var(--surface)}
.row .v{text-align:right;font-variant-numeric:tabular-nums}

.fin-grid{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(7,auto);column-gap:24px;row-gap:0;margin-bottom:64px}
.fin{padding:24px;display:grid;grid-row:span 7;grid-template-rows:subgrid;row-gap:0}
.fin .top{margin-bottom:18px}
.fin .stage{height:296px}
.fin .nav{margin-top:10px}
.fin h3{font-size:21px;line-height:1.25;margin-top:24px}
.fin .one{font-size:14.5px;line-height:1.6;margin-top:8px;margin-bottom:20px}
.fin .comb{padding-top:16px;gap:10px;margin-bottom:22px;align-content:start}
.fin .src p{font-size:13px}
.fin .scores{padding-top:18px;align-self:end}

.mid-grid{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(7,auto);column-gap:24px;row-gap:0;margin-bottom:64px}
.mid{padding:20px;display:grid;grid-row:span 7;grid-template-rows:subgrid;row-gap:0}
.mid .top{margin-bottom:14px}
.mid .mean b{font-size:22px}
.mid .stage{height:168px}
.mid .nav{margin-top:10px}
.mid h3{font-size:18px;line-height:1.3;margin-top:20px}
.mid .one{font-size:13.5px;line-height:1.6;margin-top:6px;margin-bottom:16px}
.mid .comb{padding-top:14px;gap:8px;margin-bottom:18px;align-content:start}
.mid .src p{font-size:12.5px}
.mid .scores{padding-top:14px;gap:8px;align-self:end}

.r1-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.cmp{padding:16px;display:grid;grid-template-columns:184px 1fr;gap:20px}
.media{display:flex;flex-direction:column;gap:8px}
.cmp .stage{height:118px}
.cmp .nav{height:46px;padding:0 12px;gap:8px}
.cmp .body{display:flex;flex-direction:column;padding:2px 2px 0 0;min-width:0}
.cmp .top{margin-bottom:10px}
.cmp .mean b{font-size:20px}
.cmp h3{font-size:15.5px;line-height:1.3}
.cmp .was{font:11px/1.4 var(--mono);color:var(--muted);margin-top:4px;margin-bottom:12px}
.cmp .scores{margin-top:auto;padding-top:12px;gap:7px}
.cmp .row{grid-template-columns:92px 1fr 24px;gap:10px;font-size:12px}

.r1{background:transparent;border:1px dashed rgba(0,0,0,.14);box-shadow:none}
.r1 .stage{background:rgba(0,0,0,.025)}
.r1 .nav{background:transparent}
.r1 .stage img,.r1 .nav img:first-child{opacity:.5}
.r1 h3,.r1 .mean b,.r1 .row .v{color:var(--ink2)}
.r1 .bar i{background:var(--muted)}

.foot{margin-top:56px;padding-top:20px;border-top:1px solid var(--line2);display:flex;justify-content:space-between;gap:48px;font-size:12.5px;line-height:1.6;color:var(--ink2)}
.foot p{max-width:980px;text-wrap:pretty}
.foot .r{font:11px/1.6 var(--mono);color:var(--muted);white-space:nowrap}
`;

const top3 = hybrids.slice(0, 3);
const rest = hybrids.slice(3);

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=1600">
<title>Bass hybrids board</title>
<style>${css}</style></head>
<body><main class="page">
<header class="head">
  <div>
    <div class="eyebrow">VCEEZY · Logo morph · Bass · Round 2</div>
    <h1>Bass — hybrids</h1>
    <p class="sub">You picked “combine ideas” — six combinations of the finalists, judged against them. Ranked by the mean of the same three lenses; the top three were refined.</p>
  </div>
  <dl class="legend">
    <div><dt>Instant read</dt><dd>Says “bass” frozen, at 640px and 90px, with no label and no bullseye</dd></div>
    <div><dt>Brand &amp; craft</dt><dd>Fit with the VCEEZY mark and quality of finish</dd></div>
    <div><dt>Motion &amp; morph</dt><dd>Clean logo → shape transit, and a hold loop only bass could do</dd></div>
    <div class="tk"><dt><span class="bar"><i style="width:62%"></i><b style="left:78%"></b></span></dt><dd>Grey tick: best round-1 finalist in that lens</dd></div>
  </dl>
</header>

<div class="sec"><span class="sec-t">Top hybrids</span><span class="sec-n">03 · refined</span><span class="rule"></span></div>
<section class="fin-grid">${top3.map(topCard).join("")}</section>

<div class="sec"><span class="sec-t">Also combined</span><span class="sec-n">03 · final renders</span><span class="rule"></span></div>
<section class="mid-grid">${rest.map(midCard).join("")}</section>

<div class="sec"><span class="sec-t">Round 1 finalists</span><span class="sec-n">03 · re-scored by the same judges</span><span class="rule"></span></div>
<section class="r1-grid">${r1.map(r1Card).join("")}</section>

<footer class="foot">
  <p>“vs best R1” compares each hybrid’s mean with the best re-scored round-1 finalist (Subwoofer in 3/4, ${fmt(BEST_R1)}). Shapes are drawn as vectors from each concept’s frame data at its rest pose. Navbar strips are at true scale, with the logo 90px wide.</p>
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
