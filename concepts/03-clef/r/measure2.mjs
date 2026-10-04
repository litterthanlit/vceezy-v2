import { logoOutlines, resampleClosed } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const L = logoOutlines();
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
function edges(o){
  o = resampleClosed(o, 4000);
  let it = 0, ib = 0; o.forEach((p,k)=>{ if(p[1]<o[it][1]) it=k; if(p[1]>o[ib][1]) ib=k; });
  const A=[],B=[]; for(let k=it;k!==ib;k=(k+1)%o.length)A.push(o[k]); for(let k=ib;k!==it;k=(k+1)%o.length)B.push(o[k]);
  return [A,B.reverse()];
}
const len = (p)=>{const c=[0];for(let i=1;i<p.length;i++)c.push(c[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return c;};
for (const idx of [0,2,4,6]) {
  const [A,B] = edges(L[idx]);
  // centreline approx: for each point on A, nearest on B -> width; param by arc along A
  const cA = len(A), tot = cA[cA.length-1];
  const out=[];
  for (let k=0;k<=40;k++){ const s=k/40*tot; let j=cA.findIndex(v=>v>=s); if(j<0)j=A.length-1; const p=A[j];
    let d=Infinity; for(const q of B){const dd=Math.hypot(p[0]-q[0],p[1]-q[1]); if(dd<d)d=dd;} out.push(d); }
  const mx=Math.max(...out);
  console.log(names[idx], "edge len", tot.toFixed(0), "max w", mx.toFixed(1), "profile(norm):", out.map(v=>(v/mx).toFixed(2)).join(" "));
}
