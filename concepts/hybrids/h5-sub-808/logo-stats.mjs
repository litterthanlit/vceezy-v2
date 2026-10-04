import { logoOutlines } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const names=["L0","R0","L1","R1","L2","R2","L3","R3"];
logoOutlines().forEach((o,i)=>{const xs=o.map(p=>p[0]),ys=o.map(p=>p[1]);
// max width: horizontal thickness at y=CY-ish
const y0=281.5; const hits=[];for(let k=0;k<o.length;k++){const a=o[k],b=o[(k+1)%o.length];if((a[1]-y0)*(b[1]-y0)<=0&&a[1]!==b[1]){hits.push(a[0]+(b[0]-a[0])*(y0-a[1])/(b[1]-a[1]));}}
hits.sort((a,b)=>a-b);
let A=0;for(let k=0;k<o.length;k++){const a=o[k],b=o[(k+1)%o.length];A+=a[0]*b[1]-b[0]*a[1];}
console.log(names[i],"x",Math.min(...xs).toFixed(0),Math.max(...xs).toFixed(0),"y",Math.min(...ys).toFixed(0),Math.max(...ys).toFixed(0),"midW",(hits.length>=2?(hits[hits.length-1]-hits[0]).toFixed(1):"-"),"area",Math.abs(A/2).toFixed(0));});
