import base from "../concept.mjs";
const F = 0.86, X0 = 96, X1 = 1244, YC = 285;
const squeeze = (pts) => pts.map(([x, y]) => [x, YC + (y - YC) * (F + (1 - F) * Math.max(0, Math.min(1, (x - X0) / (X1 - X0))))]);
const fix = (ps) => ps.map((p) => ({ ...p, outline: squeeze(p.outline) }));
export default { pieces: () => fix(base.pieces()), poses: () => base.poses().map((p) => ({ label: p.label, pieces: fix(p.pieces) })) };
