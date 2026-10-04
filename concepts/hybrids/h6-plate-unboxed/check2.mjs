// Slit integrity after the renderer's resample: count coincident non-adjacent sample pairs per basket piece.
import { resampleClosed } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const spec = (await import(process.argv[2] + `?t=${Date.now()}`)).default;
const roles = spec.pieces().map((p) => p.meta.role);
const sets = [["rest", spec.pieces()], ...spec.poses().map((p) => [p.label, p.pieces])];
for (const [label, ps] of sets) {
  const rep = [];
  ps.forEach((p, i) => {
    if (roles[i] !== "basket") return;
    const r = resampleClosed(p.outline);
    let pairs = 0, worst = 0;
    for (let a = 0; a < 128; a++) for (let b = a + 2; b < 128; b++) {
      if (a === 0 && b === 127) continue;
      const d = Math.hypot(r[a][0] - r[b][0], r[a][1] - r[b][1]);
      if (d < 0.5) { pairs++; worst = Math.max(worst, d); }
    }
    rep.push(`p${i}: ${pairs} pairs (max gap ${worst.toFixed(4)})`);
  });
  console.log(label.padEnd(8), rep.join(" | "));
}
