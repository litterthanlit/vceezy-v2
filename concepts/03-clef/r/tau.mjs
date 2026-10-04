const { resampleClosed, flattenPath, logoPaths } = await import("/home/user/vceezy-v2/scripts/icons/morph-kit.mjs");
const m = await import("../refined.mjs?t=" + Date.now());
const { logoFrame, intrinsic } = m._debug;
const logo = logoPaths().map((d) => resampleClosed(flattenPath(d)));
const names = ["L0","R0","L1","R1","L2","R2","L3","R3"];
logo.forEach((o, i) => { const f = intrinsic(logoFrame(o)); const t = f.tau.map(v => v * 180 / Math.PI);
  console.log(names[i], "Λ", f.Lam.toFixed(0), "τ(deg):", t.map(v => v.toFixed(0)).join(" ")); });
