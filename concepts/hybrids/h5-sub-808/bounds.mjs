import { build, POSES } from "./concept.mjs";
for (const [k, s] of Object.entries(POSES)) { const all = Object.values(build(s)).flat(); const xs = all.map(q=>q[0]), ys = all.map(q=>q[1]); console.log(k.padEnd(8), "x", Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), "y", Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0)); }
