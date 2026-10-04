import { logoOutlines, signedArea, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
const bb = (p) => { const xs=p.map(q=>q[0]), ys=p.map(q=>q[1]); return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)].map(v=>v.toFixed(0)); };
let tot=0;
logoOutlines().forEach((p,i)=>{ const a=Math.abs(signedArea(p)); tot+=a; console.log(names[i], bb(p).join(","), "area", a.toFixed(0)); });
console.log("logo ink", tot.toFixed(0));
for (const n of ["waveform","cassette","bass"]) {
  const m = (await import(`/home/user/vceezy-v2/scripts/icons/morphs/${n}.mjs`)).default;
  const ps = m(); let a=0; const all=[];
  ps.forEach(p=>{ a+=Math.abs(signedArea(p.outline)); all.push(...p.outline); });
  console.log(n, "ink", a.toFixed(0), "bbox", bb(all).join(","));
}
