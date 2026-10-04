import { logoOutlines, resampleClosed } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const L = logoOutlines();
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
L.forEach((o, i) => {
  const xs = o.map(p=>p[0]), ys = o.map(p=>p[1]);
  const per = o.reduce((a,p,k)=>k? a+Math.hypot(p[0]-o[k-1][0],p[1]-o[k-1][1]):0,0);
  // tips = topmost & bottommost points
  let top = o.reduce((a,p)=>p[1]<a[1]?p:a), bot = o.reduce((a,p)=>p[1]>a[1]?p:a);
  console.log(names[i], "x", Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), "y", Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0), "per", per.toFixed(0), "top", top.map(v=>v.toFixed(0)), "bot", bot.map(v=>v.toFixed(0)));
});
// width profile of L0: slice horizontally by y; width = max x - min x per row
for (const idx of [0,2,4,6]) {
  const o = resampleClosed(L[idx], 2000);
  const ys = o.map(p=>p[1]); const y0=Math.min(...ys), y1=Math.max(...ys);
  const row=[];
  for (let k=0;k<=20;k++){ const y=y0+(y1-y0)*k/20; 
    const xs=[]; for(let j=0;j<o.length;j++){const a=o[j],b=o[(j+1)%o.length]; if((a[1]-y)*(b[1]-y)<=0 && a[1]!==b[1]){xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));}}
    row.push(xs.length>=2? (Math.max(...xs)-Math.min(...xs)).toFixed(0):"-"); }
  console.log(names[idx], "widths by y (horizontal thickness):", row.join(" "));
}
