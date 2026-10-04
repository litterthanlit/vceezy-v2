import { curvatureCurve } from "../lib.mjs";
const HEAD_R=0.54, PHI=195, W0=0.48, rad=d=>d*Math.PI/180;
const START=[(HEAD_R-W0/2)*Math.cos(rad(PHI)),(HEAD_R-W0/2)*Math.sin(rad(PHI))];
const CURVE=[[0.9,18,55],[1.5,55,48],[1.6,48,28],[1.6,28,22],[1.75,20,32]];
const c = curvatureCurve(START, PHI+90-360, CURVE, 0.01);
const at = s => c[Math.min(c.length-1, Math.round(s/0.01))];
for (let s=0; s<=7.4; s+=0.5) { const p=at(s); const q=at(s+0.01); const th=Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI; console.log(s.toFixed(2), p.map(v=>v.toFixed(2)).join(","), "heading", th.toFixed(0)); }
const ys=c.map(p=>p[1]), xs=c.map(p=>p[0]);
console.log("top at s", (ys.indexOf(Math.min(...ys))*0.01).toFixed(2), "right at s", (xs.indexOf(Math.max(...xs))*0.01).toFixed(2), "len", (c.length-1)*0.01);
