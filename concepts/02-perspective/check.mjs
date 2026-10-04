const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const M = await import("./refined.mjs?t=" + Date.now());
const spec = M.default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const target = spec.pieces().map((p, i) => align(logo[i], resampleClosed(p.outline)));
const maxd = (A, B) => Math.max(...A.map((a, k) => Math.hypot(a[0] - B[k][0], a[1] - B[k][1])));
for (const p of [-0.2, 0, 0.001, 0.999, 1, 1.2]) {
  const fr = target.map((t, i) => spec.transit(p, logo[i], t, i));
  console.log("p", p, "maxdev logo", Math.max(...fr.map((f, i) => maxd(f, logo[i]))).toFixed(2), "maxdev target", Math.max(...fr.map((f, i) => maxd(f, target[i]))).toFixed(2));
}
// turn curve
const turn = (p) => 1 + (1 - p) ** 2 * (-1 - 0.6 * p + 6.8 * p * p);
let pk = 0, pp = 0; for (let p = 0; p <= 1; p += 0.01) if (turn(p) > pk) { pk = turn(p); pp = p; }
console.log("turn peak", (pk * M.LOOK.alpha).toFixed(1), "deg at p", pp.toFixed(2), "| p=0.1:", (turn(0.1) * M.LOOK.alpha).toFixed(1), "p=0.25:", (turn(0.25) * M.LOOK.alpha).toFixed(1));
// conveyor continuity: piece outlines at phi=1/3 equal rest with roles rotated
const a = M.build({ phi: 0 }, M.placement), b = M.build({ phi: 1 / 3 }, M.placement);
console.log("conveyor wrap: air1(phi=1/3) vs air2(phi=0)", maxd(resampleClosed(b.air1), resampleClosed(a.air2)).toFixed(2), " air0(1/3) vs air1(0)", maxd(resampleClosed(b.air0), resampleClosed(a.air1)).toFixed(2));
