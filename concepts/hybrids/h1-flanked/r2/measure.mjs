import { logoOutlines, CX, CY, signedArea } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const L = logoOutlines();
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
let tot = 0;
L.forEach((P, i) => {
  const xs = P.map(p=>p[0]), ys = P.map(p=>p[1]);
  const a = Math.abs(signedArea(P)); tot += a;
  // thickness along horizontal through CY
  const row = P.filter(p => Math.abs(p[1]-CY) < 3).map(p=>p[0]).sort((a,b)=>a-b);
  console.log(names[i], "x", Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), "y", Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0), "area", a.toFixed(0), "midrow", row.length? (row[row.length-1]-row[0]).toFixed(1):"-");
});
console.log("total logo area", tot.toFixed(0));
