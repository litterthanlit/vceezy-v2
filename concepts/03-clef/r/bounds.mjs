const m = await import("../refined.mjs?b=" + Date.now());
for (const [k, q] of Object.entries(m.POSES)) { const ps = m.build(q).flatMap(p => p.outline); const xs = ps.map(p=>p[0]), ys = ps.map(p=>p[1]);
  console.log(k.padEnd(11), "x", Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), "y", Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0)); }
let lo = [1e9,1e9], hi = [-1e9,-1e9];
for (let t = 0; t < 0.5; t += 0.005) { const ps = m.build(m.hold(t)).flatMap(p => p.outline); for (const [x,y] of ps) { lo=[Math.min(lo[0],x),Math.min(lo[1],y)]; hi=[Math.max(hi[0],x),Math.max(hi[1],y)]; } }
console.log("hold(t) sweep x", lo[0].toFixed(0), hi[0].toFixed(0), "y", lo[1].toFixed(0), hi[1].toFixed(0));
