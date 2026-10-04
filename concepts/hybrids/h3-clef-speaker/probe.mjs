import mod, { STAFF } from "./src/clef.mjs";
const ps = mod.pieces();
const box = (pts)=>{const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)].map(v=>v.toFixed(0)).join(',')};
console.log('STAFF',STAFF.toFixed(1));
ps.forEach((p,i)=>console.log(i,p.meta.role,'origin',p.origin.map(v=>v.toFixed(0)).join(','),'box',box(p.outline)));
console.log('all', box(ps.flatMap(p=>p.outline)));
