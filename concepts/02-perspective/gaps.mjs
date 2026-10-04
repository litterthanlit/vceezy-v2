const M = await import("./refined.mjs?t=" + Date.now());
const { resampleClosed } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const ps = Object.fromEntries(M.pieces().map((p) => [p.meta.role, resampleClosed(p.outline)]));
// distance between two outlines, split by y above/below the rim centre
const segd = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const dist = (A, B, f) => { let m = Infinity; for (const p of A) if (f(p)) for (let k = 0; k < B.length; k++) m = Math.min(m, segd(p, B[k], B[(k + 1) % B.length])); return m; };
const cy = M.placement[1];
for (const [a, b] of [["lipThin", "lipHeavy"], ["lipThin", "fer"], ["fer", "plate"], ["lipHeavy", "air1"], ["air1", "air2"], ["cap", "lipThin"], ["cap", "lipHeavy"]]) {
  console.log(a, b, "top", dist(ps[a], ps[b], (p) => p[1] < cy).toFixed(1), "bottom", dist(ps[a], ps[b], (p) => p[1] >= cy).toFixed(1));
}
