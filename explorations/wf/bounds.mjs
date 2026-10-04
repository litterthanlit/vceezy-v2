import { logoOutlines, signedArea } from "/home/user/vceezy-v2/.claude/worktrees/agent-a58c6280ff1b029c7/scripts/icons/morph-kit.mjs";
const names = ["L0", "R0", "L1", "R1", "L2", "R2", "L3", "R3"];
logoOutlines().forEach((o, i) => {
  const xs = o.map((p) => p[0]);
  const ys = o.map((p) => p[1]);
  const cx = xs.reduce((a, b) => a + b) / xs.length;
  const cy = ys.reduce((a, b) => a + b) / ys.length;
  console.log(names[i], "x", Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), "y", Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0), "c", cx.toFixed(0), cy.toFixed(0), "area", Math.abs(signedArea(o)).toFixed(0));
});
