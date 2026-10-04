// raw composition study (no resampling): node comp.mjs out.png
import sharp from "/home/user/vceezy-v2/node_modules/sharp/lib/index.js";
import { CX, CY, brush, resampleClosed, flattenPath, logoPaths } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const cassette = (await import("/home/user/vceezy-v2/scripts/icons/morphs/cassette.mjs")).default;
const D = Math.PI / 180;
const polar = (r, a, c = [CX, CY]) => [c[0] + r * Math.cos(a * D), c[1] + r * Math.sin(a * D)];
const disc = (c, r, n = 120) => Array.from({ length: n }, (_, i) => polar(r, (360 * i) / n, c));
const ringW = (a, L, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((a - L) * D))) / 2;
// ring as two paths via evenodd: outer circle + inner offset
const ringPath = (R, W, L, n = 360) => {
  const o = [], i = [];
  for (let k = 0; k < n; k++) { const a = (360 * k) / n; o.push(polar(R, a)); i.push(polar(R - ringW(a, L, W), a)); }
  return [o, i];
};
function rrect(S, Rc, fw) { // returns [outer, inner] loops
  const loop = (h, r) => { const pts = []; const cs = [[CX + h - r, CY + h - r, 0], [CX - h + r, CY + h - r, 90], [CX - h + r, CY - h + r, 180], [CX + h - r, CY - h + r, 270]];
    for (const [x, y, a0] of cs) for (let k = 0; k <= 30; k++) pts.push(polar(r, a0 + (90 * k) / 30, [x, y])); return pts; };
  return [loop(S + fw / 2, Rc + fw / 2), loop(S - fw / 2, Math.max(1, Rc - fw / 2))];
}
const P = (loops) => loops.map((l) => "M" + l.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z").join("");
function comp(o) {
  const paths = [];
  const S = o.S ?? 240, Rc = o.Rc ?? 66, fw = o.fw ?? 26;
  paths.push(P(rrect(S, Rc, fw)));
  const sc = S - Rc;
  for (const [sx, sy] of o.screws ?? [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const c = [CX + sx * sc, CY + sy * sc], r = o.screwR ?? 31;
    if (o.moon) { const off = o.moon * r, la = (o.light ?? 225) * D; const c2 = [c[0] + off * Math.cos(la), c[1] + off * Math.sin(la)];
      paths.push(P([disc(c, r), disc(c2, r * (o.moonR ?? 0.92))])); } else paths.push(P([disc(c, r)]));
  }
  paths.push(P(ringPath(o.surR ?? 180, o.surW ?? [24, 66], o.light ?? 225)));
  if (o.coneW) paths.push(P(ringPath(o.coneR ?? 106, o.coneW, o.coneLight ?? 225)));
  paths.push(P([disc([CX, CY], o.capR ?? 60)]));
  return paths;
}
const logo = logoPaths().map((d) => flattenPath(d));
const cas = cassette().map((p) => p.outline);
const W = 520, H = Math.round((W * 595) / 1341);
const g = (paths, x, y, w, fg = "#1A1A1A") => `<g transform="translate(${x},${y}) scale(${w / 1341})">${paths.map((d) => `<path fill-rule="evenodd" fill="${fg}" d="${d}"/>`).join("")}</g>`;
const V = {
  "F base": { surW: [34, 70], coneR: 100, coneW: [11, 11], capR: 56 },
  "F screw33": { surW: [34, 70], coneR: 100, coneW: [11, 11], capR: 56, screwR: 33 },
  "F moon screws": { surW: [34, 70], coneR: 100, coneW: [11, 11], capR: 56, screwR: 33, moon: 0.34, moonR: 0.9 },
  "F opp lip 18/7": { surW: [34, 70], coneR: 100, coneW: [18, 7], capR: 56, screwR: 33 },
  "F frame 22": { fw: 22, surW: [34, 70], coneR: 100, coneW: [11, 11], capR: 56, screwR: 33 },
  "F frame 30": { fw: 30, surW: [34, 70], coneR: 100, coneW: [11, 11], capR: 56, screwR: 32 },
  "F cap 64 lip 108": { surW: [32, 68], coneR: 108, coneW: [11, 11], capR: 64, screwR: 33 },
  "F light 210": { surW: [34, 70], light: 210, coneR: 100, coneW: [11, 11], capR: 56, screwR: 33 },
};
let body = "", x = 0, y = 0, col = 0;
for (const [label, o] of Object.entries(V)) {
  const ps = comp(o);
  body += `<text x="${x + 8}" y="${y + 16}" font-family="monospace" font-size="13" fill="#555">${label}</text><rect x="${x}" y="${y + 22}" width="${W}" height="${H}" fill="#fff"/>` + g(ps, x, y + 22, W);
  const y2 = y + 22 + H + 4;
  body += `<rect x="${x}" y="${y2}" width="${W}" height="62" fill="#FCFCFC"/>` + g(ps, x + 10, y2 + 11, 90) + g(logo.map((l) => P([l])), x + 110, y2 + 11, 90) + g(cas.map((l) => P([l])), x + 210, y2 + 11, 90) + g(ps, x + 320, y2 + 16, 64) + g(ps, x + 400, y2 + 20, 44);
  col++; x += W + 10;
  if (col % 4 === 0) { x = 0; y += 22 + H + 4 + 62 + 12; }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${4 * (W + 10)}" height="${y + (col % 4 ? 22 + H + 70 : 0)}"><rect width="100%" height="100%" fill="#EEE"/>${body}</svg>`;
await sharp(Buffer.from(svg)).png().toFile(process.argv[2]);
console.log("ok");
