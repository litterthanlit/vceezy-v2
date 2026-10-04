import { logoOutlines, signedArea, SPATIAL } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const L = logoOutlines();
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
let tot=0;
L.forEach((o,i)=>{const xs=o.map(p=>p[0]), ys=o.map(p=>p[1]); const a=Math.abs(signedArea(o)); tot+=a;
 let per=0; for(let k=0;k<o.length;k++){const q=o[(k+1)%o.length]; per+=Math.hypot(q[0]-o[k][0],q[1]-o[k][1]);}
 console.log(names[i], "x",Math.min(...xs).toFixed(0),Math.max(...xs).toFixed(0),"y",Math.min(...ys).toFixed(0),Math.max(...ys).toFixed(0),"area",a.toFixed(0),"meanW",(2*a/per*2).toFixed(1));});
console.log("total", tot.toFixed(0));
