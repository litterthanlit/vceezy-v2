import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const m = await import(pathToFileURL(resolve(process.argv[2])).href + "?t=" + Date.now());
const roles = m.clef.opt.order;
const ext = roles.map(() => [1e9, -1e9, 0, 0]);
for (let k = 0; k <= 500; k++) {
  const t = k / 1000;
  m.clef.build(m.hold(t)).forEach((p, i) => { for (const [x, y] of p.outline) { if (y < ext[i][0]) { ext[i][0] = y; ext[i][2] = t; } if (y > ext[i][1]) { ext[i][1] = y; ext[i][3] = t; } } });
}
roles.forEach((r, i) => console.log(r.padEnd(8), "ymin", ext[i][0].toFixed(1), "@", ext[i][2], " ymax", ext[i][1].toFixed(1), "@", ext[i][3]));
