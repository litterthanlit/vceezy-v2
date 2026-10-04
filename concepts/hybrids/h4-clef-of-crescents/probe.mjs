import { makeClef, framesOf } from "./core.mjs";
import { logoFrame, intrinsic, resampleClosed } from "./lib.mjs";
import { logoOutlines } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const mod = await import("./" + process.argv[2]);
const clef = mod.clef;
const FR = framesOf(clef, {});
const V = clef.toLogo(clef.P.hollow);
console.log("V", V.map(Math.round), "K", clef.K.toFixed(1));
const logo = logoOutlines().map((o) => resampleClosed(o, 128));
const deg = (a) => ((a * 180) / Math.PI).toFixed(0);
clef.opt.order.forEach((role, i) => {
  const s = intrinsic(logoFrame(logo[i]));
  const pol = (M) => [Math.atan2(M[1] - V[1], M[0] - V[0]), Math.hypot(M[0] - V[0], M[1] - V[1])];
  const [a0, r0] = pol(s.M);
  let line = `${["L0","R0","L1","R1","L2","R2","L3","R3"][i]}→${role.padEnd(8)} src M ${s.M.map(Math.round)} H ${deg(s.H)} a ${deg(a0)} r ${r0.toFixed(0)} Lam ${s.Lam.toFixed(0)} wmax ${Math.max(...s.wl).toFixed(0)}`;
  if (FR[role]) {
    const d = intrinsic(FR[role]);
    const [a1, r1] = pol(d.M);
    line += ` | dst M ${d.M.map(Math.round)} H ${deg(d.H)} a ${deg(a1)} r ${r1.toFixed(0)} Lam ${d.Lam.toFixed(0)} wmax ${Math.max(...d.wl, ...d.wr).toFixed(0)}`;
  }
  console.log(line);
});
