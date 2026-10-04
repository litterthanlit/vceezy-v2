// node bounds.mjs <module> [json-timing]: y/x extent of every transit frame
import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const [, , mp, tj] = process.argv;
const M = await import(pathToFileURL(resolve(mp)).href + `?t=${Date.now()}`);
const spec = tj ? M.make({ timing: JSON.parse(tj) }) : M.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const tgt = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
let worst = 0; const rows = [];
for (let j = 0; j <= 40; j++) { const p = j / 40; const f = tgt.map((t, i) => spec.transit(p, logo[i], t, i)).flat();
  const ys = f.map((q) => q[1]), xs = f.map((q) => q[0]); const y0 = Math.min(...ys), y1 = Math.max(...ys);
  const over = Math.max(0, 12 - y0, y1 - 583); worst = Math.max(worst, over); if (j % 4 === 0 || over > 0) rows.push(`p=${p.toFixed(3)} y ${y0.toFixed(0)}..${y1.toFixed(0)} x ${Math.min(...xs).toFixed(0)}..${Math.max(...xs).toFixed(0)}${over ? "  OVER " + over.toFixed(0) : ""}`); }
console.log(rows.join("\n")); console.log("worst overflow", worst.toFixed(1));
