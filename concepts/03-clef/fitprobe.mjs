import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const { resampleClosed, align, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const spec = (await import(pathToFileURL(resolve(process.argv[2])).href)).default;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const pcs = spec.pieces();
const target = pcs.map((p, i) => align(logo[i], resampleClosed(p.outline)));
const cen = (a) => a.reduce((s, p) => [s[0] + p[0] / a.length, s[1] + p[1] / a.length], [0, 0]);
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
target.forEach((b, i) => {
  const a = logo[i]; const ca = cen(a), cb = cen(b);
  let sxx=0, sxy=0, na=0, nb=0;
  a.forEach((p,k)=>{const u=[p[0]-ca[0],p[1]-ca[1]],v=[b[k][0]-cb[0],b[k][1]-cb[1]];sxx+=u[0]*v[0]+u[1]*v[1];sxy+=u[0]*v[1]-u[1]*v[0];na+=u[0]**2+u[1]**2;nb+=v[0]**2+v[1]**2;});
  console.log(names[i], (pcs[i].meta?.role||"").padEnd(9), "from", ca.map(v=>v.toFixed(0)).join(","), "to", cb.map(v=>v.toFixed(0)).join(","), "rot", (Math.atan2(sxy,sxx)*180/Math.PI).toFixed(0), "scale", Math.sqrt(nb/na).toFixed(2));
});
