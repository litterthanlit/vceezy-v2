const { resampleClosed } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const M = await import("./refined.mjs?t=" + Date.now());
const segd = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const dist = (A, B, f) => { let m = Infinity; for (const p of A) if (f(p)) for (let k = 0; k < B.length; k++) m = Math.min(m, segd(p, B[k], B[(k + 1) % B.length])); return m; };
const c = M.placement;
const target = +process.argv[2] || 10.5;
let best = null;
for (let t = -1.2; t <= 1.2001; t += 0.05) for (let b = -1.2; b <= 1.2001; b += 0.05) {
  const look = { ...M.LOOK, rimTrim: [t, b] };
  const parts = M.build({}, c, look);
  const A = resampleClosed(parts.lipThin), B = resampleClosed(parts.lipHeavy);
  const gt = dist(A, B, (p) => p[1] < c[1]), gb = dist(A, B, (p) => p[1] >= c[1]);
  const err = (gt - target) ** 2 + (gb - target) ** 2;
  if (!best || err < best.err) best = { err, t: +t.toFixed(2), b: +b.toFixed(2), gt, gb };
}
console.log(best);
