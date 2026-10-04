import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const m = (await import(pathToFileURL(resolve(process.argv[2])).href + "?f=" + Date.now())).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = m.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
const rows = [];
for (let f = 0; f <= 40; f++) { const p = f / 40; const fr = target.map((t, i) => m.transit(p, logo[i], t, i));
  const ys = fr.flat().map(q => q[1]), xs = fr.flat().map(q=>q[0]);
  rows.push(`p=${p.toFixed(3)} y[${Math.min(...ys).toFixed(0)},${Math.max(...ys).toFixed(0)}] x[${Math.min(...xs).toFixed(0)},${Math.max(...xs).toFixed(0)}]`); }
console.log(rows.filter((_, k) => k % 2 == 0).join("\n"));
