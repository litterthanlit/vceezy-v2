import mod, { stateAt } from "./concept.mjs";
const { resampleClosed, flattenPath, logoPaths, align } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const box = (pss) => { let a = [1e9, -1e9, 1e9, -1e9]; for (const ps of pss) for (const [x, y] of ps) { a = [Math.min(a[0], x), Math.max(a[1], x), Math.min(a[2], y), Math.max(a[3], y)]; } return a.map((v) => v.toFixed(0)); };
let worst = [1e9, -1e9, 1e9, -1e9];
for (let t = 0; t < 0.5; t += 0.005) {
  const b = box(mod.build(stateAt(t)).map((p) => p.outline)).map(Number);
  worst = [Math.min(worst[0], b[0]), Math.max(worst[1], b[1]), Math.min(worst[2], b[2]), Math.max(worst[3], b[3])];
}
console.log("hold beat bounds x", worst[0], worst[1], "y", worst[2], worst[3]);
const target = mod.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
let tw = [1e9, -1e9, 1e9, -1e9];
for (let p = 0; p <= 1; p += 0.01) {
  const b = box(target.map((t, i) => mod.transit(p, logo[i], t, i))).map(Number);
  tw = [Math.min(tw[0], b[0]), Math.max(tw[1], b[1]), Math.min(tw[2], b[2]), Math.max(tw[3], b[3])];
}
console.log("transit bounds x", tw[0], tw[1], "y", tw[2], tw[3]);
console.log("rest", box(mod.pieces().map((p) => p.outline)));
