import { logoFrame, intrinsic, outlineFrom, resampleClosed, mixF } from "./lib.mjs";
import { logoOutlines } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";
const logo = logoOutlines().map((o) => resampleClosed(o, 128));
const pieces = logo.map((o) => { const f = intrinsic(logoFrame(o)); return { outline: outlineFrom(f, f.M, f.H) }; });
const half = logo.map((o) => { const f = intrinsic(logoFrame(o)); const r = mixF(f, f, 0, 1); return { outline: outlineFrom(r, [f.M[0], f.M[1] + 0], f.H) }; });
export default { pieces: () => pieces, poses: () => [{ label: "logo", pieces: logo.map((o) => ({ outline: o })) }, { label: "rounded", pieces: half }] };
