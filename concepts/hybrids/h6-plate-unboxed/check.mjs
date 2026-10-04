import { resampleClosed } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const mod = (await import(process.argv[2] + `?t=${Date.now()}`));
const spec = mod.default;
console.log("solution", JSON.stringify(spec.opts.sol, (k, v) => typeof v === "number" ? +v.toFixed(3) : v));
const sets = [["rest", spec.pieces()], ...(spec.poses ? spec.poses().map((p) => [p.label, p.pieces]) : [])];
for (const [label, ps] of sets) {
  const rep = [];
  for (const i of [0, 1, 4, 5]) {
    const p = ps[i];
    const r = resampleClosed(p.outline);
    const { J1, S, rs } = p.meta;
    const u = [J1[0] - S[0], J1[1] - S[1]]; const ul = Math.hypot(...u);
    const E = [S[0] + (u[0] / ul) * rs, S[1] + (u[1] / ul) * rs];
    const dmin = (q) => Math.min(...r.map((s) => Math.hypot(s[0] - q[0], s[1] - q[1])));
    // points near E: count samples within 0.05
    const nearE = r.filter((s) => Math.hypot(s[0] - E[0], s[1] - E[1]) < 0.05).length;
    const nearJ = r.filter((s) => Math.hypot(s[0] - J1[0], s[1] - J1[1]) < 0.05).length;
    rep.push(`p${i}: J1 ${dmin(J1).toFixed(4)} (x${nearJ}) E ${dmin(E).toFixed(4)} (x${nearE})`);
  }
  console.log(label.padEnd(8), rep.join(" | "));
}
