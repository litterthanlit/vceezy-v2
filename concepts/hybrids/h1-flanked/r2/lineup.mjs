import { readFileSync, writeFileSync } from "fs";
import { execFileSync } from "child_process";
const K = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const logo = K.logoPaths().map((d) => K.resampleClosed(K.flattenPath(d)));
const eng = (ps) => ps.map((p, i) => K.align(logo[i], K.resampleClosed(p.outline ?? p)));
const d = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
const inner = (P) => P.map((p) => `<path fill="#1A1A1A" d="${d(p)}"/>`).join("");
const C = "/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/concepts";
const fromHtml = (dir) => { const h = readFileSync(`${dir}/still.html`, "utf8"); return h.match(/<svg[\s\S]*?<\/svg>/)[0].replace(/<svg[^>]*>/, "").replace(/<\/svg>$/, ""); };
const ref = (await import(`${C}/hybrids/h1-flanked/refined.mjs?t=${Date.now()}`)).default.pieces();
const items = [
  ["logo", inner(logo)],
  ["waveform", inner(eng((await import("/home/user/vceezy-v2/scripts/icons/morphs/waveform.mjs")).default()))],
  ["cassette", inner(eng((await import("/home/user/vceezy-v2/scripts/icons/morphs/cassette.mjs")).default()))],
  ["00-current", fromHtml(`${C}/00-current`)],
  ["02-persp", fromHtml(`${C}/02-perspective/refined`)],
  ["01-driver", fromHtml(`${C}/01-driver/refined`)],
  ["03-clef", fromHtml(`${C}/03-clef/refined`)],
  ["h1 old", fromHtml(`${C}/hybrids/h1-flanked/final`)],
  ["h1 REFINED", inner(eng(ref))],
];
const svg = (inn, w, h, extra = "") => `<svg width="${w}" height="${h}" viewBox="0 0 1341 595" style="display:block;overflow:visible;${extra}">${inn}</svg>`;
const cells = items.map(([id, inn]) => `<div class="col"><div class="cap">${id}</div><div class="box">${svg(inn, 90, 40)}</div><div class="box">${svg(inn, 90, 40, "filter:blur(1.6px)")}</div><div class="box">${svg(inn, 54, 24)}</div><div class="box dark">${svg(inn, 90, 40).replace(/#1A1A1A/g, "#85FF89")}</div></div>`).join("");
writeFileSync("lineup.html", `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#FCFCFC;font:11px ui-monospace,monospace;color:#6B6B6B;display:flex;gap:6px;padding:12px}.col{display:flex;flex-direction:column;gap:8px;align-items:center}.box{width:110px;height:56px;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:10px}.big{width:120px;height:70px;overflow:hidden}.dark{background:#050a05}</style>${cells}`);
execFileSync("/opt/pw-browsers/chromium-1194/chrome-linux/chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--screenshot=${process.cwd()}/lineup.png`, "--window-size=1150,330", `file://${process.cwd()}/lineup.html`], { stdio: "ignore" });
console.log("ok");
