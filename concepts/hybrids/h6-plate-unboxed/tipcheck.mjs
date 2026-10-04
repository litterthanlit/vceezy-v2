// distance from each pointed tip to its nearest resample (0 = exact)
import { resampleClosed } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const spec = (await import(process.argv[2] + `?t=${Date.now()}`)).default;
const sets = [["rest", spec.pieces()], ...spec.poses().map((p) => [p.label, p.pieces])];
for (const [label, ps] of sets) {
  const out = [];
  for (const i of [0, 7]) {
    const raw = ps[i].outline;
    const r = resampleClosed(raw);
    // tips: for surround, raw[0] and raw[360]; for basket, free tip = K a0 tip -> find raw point with max distance from J1 among crescent
    const tips = i === 7 ? [raw[0], raw[360]] : [raw[ps[i].meta ? 0 : 0]];
    if (i === 0) {
      const J1 = raw[0];
      let far = null, fd = -1; for (const q of raw.slice(244)) { const d = Math.hypot(q[0]-J1[0], q[1]-J1[1]); if (d > fd) { fd = d; far = q; } }
      tips.push(far);
    }
    out.push(`p${i}: ` + tips.map((t) => Math.min(...r.map((q) => Math.hypot(q[0]-t[0], q[1]-t[1])))).map((v) => v.toFixed(3)).join(", "));
  }
  console.log(label.padEnd(8), out.join(" | "));
}
