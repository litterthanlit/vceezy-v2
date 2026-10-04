const KIT = "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const { resampleClosed, align, flattenPath, logoPaths, signedArea } = await import(KIT);
const m = await import("./concept.mjs");
const spec = m.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
let bx = [1e9, -1e9], by = [1e9, -1e9];
const acc = (pcs) => pcs.flat().forEach(([x, y]) => { bx = [Math.min(bx[0], x), Math.max(bx[1], x)]; by = [Math.min(by[0], y), Math.max(by[1], y)]; });
for (let k = 0; k <= 100; k++) acc(target.map((t, i) => spec.transit(k / 100, logo[i], t, i)));
console.log("transit x", bx.map((v) => v.toFixed(0)).join("-"), "y", by.map((v) => v.toFixed(0)).join("-"));
bx = [1e9, -1e9]; by = [1e9, -1e9];
let minArea = Infinity, nanCount = 0;
for (let k = 0; k <= 200; k++) { const ps = m.pieces(m.stateAt(k / 100)); ps.forEach((p) => { if (p.outline.some(([x, y]) => !isFinite(x) || !isFinite(y))) nanCount++; minArea = Math.min(minArea, Math.abs(signedArea(resampleClosed(p.outline)))); }); acc(ps.map((p) => p.outline)); }
console.log("hold   x", bx.map((v) => v.toFixed(0)).join("-"), "y", by.map((v) => v.toFixed(0)).join("-"), "min piece area", minArea.toFixed(0), "nan", nanCount);
// p=0 / p=1 exactness
const e0 = target.map((t, i) => spec.transit(0, logo[i], t, i)).every((pc, i) => pc.every((q, k) => q[0] === logo[i][k][0] && q[1] === logo[i][k][1]));
const e1 = target.map((t, i) => spec.transit(1, logo[i], t, i)).every((pc, i) => pc.every((q, k) => q[0] === target[i][k][0] && q[1] === target[i][k][1]));
console.log("p=0 exact logo", e0, " p=1 exact target", e1, " pieces", spec.pieces().length);
