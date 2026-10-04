// Round-2 variant explorer: three ways to build ((◉)).
import { C, CX, polar, moon, ringW, loopRing, ringHalf, disc } from "./lib.mjs";
export { CX };

const LUGS = [45, 135, 225, 315];
const piece = (outline, role, extra = {}) => ({ outline, origin: C, meta: { role, ...extra } });

const waves = (o) => {
  const inner = (side) => moon(o.wIn.R, o.wIn.a, o.wIn.T, side);
  const outer = (side) => moon(o.wOut.R, o.wOut.a, o.wOut.T, side);
  return [piece(outer(180), "wave"), piece(outer(0), "wave"), piece(inner(180), "wave"), piece(inner(0), "wave")];
};

export const VARIANTS = {
  // A: thin machined frame halves with 4 lugs, eccentric lit surround, solid cap
  A: {
    wIn: { R: 282, a: 42, T: 44 },
    wOut: { R: 356, a: 35, T: 50 },
    build(o) {
      const fr = (side) => ringHalf(side, { Rm: 200, w: 22, gapDeg: 2.5, tipDeg: 26, lugs: LUGS, lugR: 214, lugRho: 22, fillet: 14 });
      const sur = loopRing(180, (a) => ringW(a, 225, [22, 62]), 225);
      return [...waves(o), piece(fr(-1), "frame"), piece(fr(1), "frame"), piece(sur, "surround"), piece(disc(64), "cap")];
    },
  },
  // B: fat surround halves carry the lugs directly; thin cone lip; solid cap
  B: {
    wIn: { R: 282, a: 42, T: 44 },
    wOut: { R: 356, a: 35, T: 50 },
    build(o) {
      const sh = (side) => ringHalf(side, { Rm: 182, w: (a) => ringW(a, 225, [40, 64]), gapDeg: 2.5, tipDeg: 30, lugs: LUGS, lugR: 212, lugRho: 24, fillet: 16 });
      const lip = loopRing(118, () => 12, 45);
      return [...waves(o), piece(sh(-1), "surround"), piece(sh(1), "surround"), piece(lip, "lip"), piece(disc(60), "cap")];
    },
  },
  // C: frame halves with lugs, even surround, cap shaded as a crescent dome
  C: {
    wIn: { R: 282, a: 42, T: 44 },
    wOut: { R: 356, a: 35, T: 50 },
    build(o) {
      const fr = (side) => ringHalf(side, { Rm: 200, w: 22, gapDeg: 2.5, tipDeg: 26, lugs: LUGS, lugR: 214, lugRho: 22, fillet: 14 });
      const sur = loopRing(180, () => 44, 225);
      const cap = moon(78, 150, 46, 45);
      return [...waves(o), piece(fr(-1), "frame"), piece(fr(1), "frame"), piece(sur, "surround"), piece(cap, "cap")];
    },
  },
};

export const make = (key, over = {}) => {
  const o = { ...VARIANTS[key], ...over };
  return { pieces: () => o.build(o) };
};
