const m = await import("../refined.mjs?d=" + Date.now());
const { STAFF } = m;
const ps = m.default.pieces();
const head = ps[4]; const c = head.meta.c;
const R = 0.54 * STAFF;
// points of head outline outside the circle
const out = head.outline.map(([x, y]) => [x, y, Math.hypot(x - c[0], y - c[1]) - R, Math.atan2(y - c[1], x - c[0]) * 180 / Math.PI]).filter((p) => p[2] > 0.5);
console.log("STAFF", STAFF.toFixed(2), "R", R.toFixed(1), "head pts outside circle:", out.length);
console.log(out.filter((_, k) => k % 10 == 0).map((p) => `${p[3].toFixed(0)}°:+${p[2].toFixed(1)}`).join(" "));
const rise = ps[2];
const ro = rise.outline.map(([x, y]) => [Math.hypot(x - c[0], y - c[1]) - R, Math.atan2(y - c[1], x - c[0]) * 180 / Math.PI]);
console.log("rise first/last pts (dr, ang):", ro.slice(0, 3).map(p=>p.map(v=>v.toFixed(1))), ro.slice(-3).map(p=>p.map(v=>v.toFixed(1))));
