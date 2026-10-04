import { logoPaths, flattenPath, resampleClosed } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
logo.forEach((o, i) => {
  const xs = o.map(p=>p[0]), ys = o.map(p=>p[1]);
  console.log(names[i], "x", Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), "y", Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0));
});
