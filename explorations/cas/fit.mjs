import { logoOutlines, CX, CY } from "/home/user/vceezy-v2/.claude/worktrees/agent-a3fb2a024ecc413bf/scripts/icons/morph-kit.mjs";
// Kasa circle fit
function fit(pts) {
  let sx = 0, sy = 0, n = pts.length;
  for (const [x, y] of pts) { sx += x; sy += y; }
  const mx = sx / n, my = sy / n;
  let suu = 0, svv = 0, suv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
  for (const [x, y] of pts) {
    const u = x - mx, v = y - my;
    suu += u * u; svv += v * v; suv += u * v;
    suuu += u * u * u; svvv += v * v * v; suvv += u * v * v; svuu += v * u * u;
  }
  const a = (suuu + suvv) / 2, b = (svvv + svuu) / 2;
  const det = suu * svv - suv * suv;
  const uc = (a * svv - b * suv) / det, vc = (b * suu - a * suv) / det;
  const cx = uc + mx, cy = vc + my;
  const r = Math.sqrt(uc * uc + vc * vc + (suu + svv) / n);
  return [cx, cy, r];
}
const names = ["L0", "R0", "L1", "R1", "L2", "R2", "L3", "R3"];
logoOutlines().forEach((o, i) => {
  const [cx, cy, r] = fit(o);
  // angular span of points around the fitted centre
  const angs = o.map(([x, y]) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI);
  const rs = o.map(([x, y]) => Math.hypot(x - cx, y - cy));
  console.log(names[i], "centre", cx.toFixed(0), cy.toFixed(0), "r", r.toFixed(0), "rmin", Math.min(...rs).toFixed(0), "rmax", Math.max(...rs).toFixed(0), "ang", Math.min(...angs.map((a) => (a + 360) % 360)).toFixed(0), Math.max(...angs.map((a) => (a + 360) % 360)).toFixed(0));
});
