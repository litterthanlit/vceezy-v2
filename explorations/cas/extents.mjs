import { logoOutlines, CX, CY } from "/home/user/vceezy-v2/.claude/worktrees/agent-a3fb2a024ecc413bf/scripts/icons/morph-kit.mjs";
const names = ["L0", "R0", "L1", "R1", "L2", "R2", "L3", "R3"];
logoOutlines().forEach((o, i) => {
  const xs = o.map((p) => p[0]);
  const ys = o.map((p) => p[1]);
  // thickness at the centre row: span of x where the outline crosses y=CY
  const cross = [];
  for (let k = 0; k < o.length; k++) {
    const a = o[k], b = o[(k + 1) % o.length];
    if ((a[1] - CY) * (b[1] - CY) <= 0 && a[1] !== b[1]) cross.push(a[0] + ((CY - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
  }
  cross.sort((p, q) => p - q);
  console.log(names[i], "x", Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), "y", Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0), "midrow", cross.map((c) => c.toFixed(0)).join(","));
});
console.log(CX, CY);
