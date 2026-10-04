import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const spec = (await import(pathToFileURL(resolve(process.argv[2])).href)).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
for (const p of process.argv[3].split(",").map(Number)) {
  console.log("p", p, target.map((t, i) => { const f = spec.transit(p, logo[i], t, i); return names[i] + ":" + Math.min(...f.map(q => q[1])).toFixed(0) + "/" + Math.max(...f.map(q => q[1])).toFixed(0); }).join(" "));
}
