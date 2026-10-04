// Offline simulation of the bass behaviour: bounds + NaN check over a full cycle.
import { bass } from "@/components/icons/morphs/bass";
import { morphTargets, logoPoints } from "@/components/icons/logo-morph-data";
import type { PieceFrame, Vec } from "@/components/icons/morphs/types";

const target = morphTargets.bass;
const s = bass.init();
const live: Vec = [0, 0];
const out: Vec = [0, 0];
let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, nan = 0;
let worst = "";
const dt = 1 / 120;
// fake spring progress: in over 0.3 s with overshoot, hold, out
const prog = (t: number, i: number, leaveAt: number) => {
  const rank = 3 - Math.floor(i / 2);
  const tin = t - rank * 0.06;
  const tout = t - leaveAt - rank * 0.06;
  const spring = (u: number) => (u <= 0 ? 0 : 1 - Math.exp(-u * 9) * Math.cos(u * 14));
  if (tout > 0) return 1 - spring(tout);
  return spring(tin);
};
const leaveAt = 3.3;
let leftCalled = false;
for (let t = 0; t < 5; t += dt) {
  if (!leftCalled && t >= leaveAt) {
    bass.onLeave?.(s);
    leftCalled = true;
  }
  bass.frame?.(s, t, dt);
  for (let i = 0; i < 8; i++) {
    const p = prog(t, i, leaveAt);
    if (p === 0) continue;
    const f: PieceFrame = { i, p, amt: Math.min(1, Math.max(0, p)), t, leaving: leftCalled, piece: target[i] };
    bass.piece?.(s, f);
    const to = f.piece.pts;
    const from = logoPoints[i];
    for (let k = 0; k < to.length; k += 2) {
      bass.point?.(s, f, to[k], to[k + 1], k >> 1, live);
      bass.blend?.(s, f, from[k], from[k + 1], live[0], live[1], k >> 1, out);
      if (!Number.isFinite(out[0]) || !Number.isFinite(out[1])) nan++;
      const alpha = bass.opacity ? bass.opacity(s, f) : 1;
      if (alpha < 0.05) continue;
      if (out[1] < minY) { minY = out[1]; worst = `minY t=${t.toFixed(2)} i=${i} p=${p.toFixed(2)}`; }
      if (out[1] > maxY) maxY = out[1];
      if (out[0] < minX) minX = out[0];
      if (out[0] > maxX) maxX = out[0];
    }
  }
}
console.log({ minX: minX.toFixed(1), maxX: maxX.toFixed(1), minY: minY.toFixed(1), maxY: maxY.toFixed(1), nan, worst });
