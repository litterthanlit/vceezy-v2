/**
 * Shared drawing tools for the cradled gear set: the logo's outer crescents
 * hold one solid, tilted object, and its detail is cut out of the ink.
 */
import { CORE7 } from "./core7-traced.mjs";
import { flattenPath } from "../morph-kit.mjs";

export const HX = 667;
export const HY = 290;

/** The floor the object stands on: everything on it stops at this ellipse. */
const FLOOR = { rx: 300, ry: 186 };

const cradleL = flattenPath(CORE7.knob.cradleL);
const cradleR = flattenPath(CORE7.knob.cradleR);

/**
 * Both cradle pieces. `extra` is meta for the first, read by the runtime:
 * `cut` is one path, `parts` and `halos` are lists of paths packed into one
 * string, since meta holds no string arrays.
 */
export const cradle = ({ parts, halos, ...extra } = {}) => [
  { outline: cradleL, origin: [HX, HY], meta: { role: "cradle", ...extra, ...(parts && { parts: parts.join("|") }), ...(halos && { halos: halos.join("|") }) } },
  { outline: cradleR, origin: [HX, HY], meta: { role: "cradle" } },
];

export const piece = (outline, meta = {}) => ({ outline, origin: middle(outline), meta });

export const middle = (pts) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};

/** Tilted table top: u runs -1..1 left to right, v runs 0..1 back to front. */
export const onTable = (u, v) => {
  const depth = v * (0.62 + 0.38 * v);
  return [HX + u * (196 + 150 * depth), 104 + 372 * depth];
};

export const tableQuad = (u0, u1, v0, v1) => [onTable(u0, v0), onTable(u1, v0), onTable(u1, v1), onTable(u0, v1)];

export const ellipse = (cx, cy, rx, ry, turn = 0, from = 0, to = 2 * Math.PI, steps = 96) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    const [x, y] = [rx * Math.cos(a), ry * Math.sin(a)];
    return [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)];
  });

/** Keep the part of a polygon inside the floor ellipse. */
export function onFloor(poly, inset = 0) {
  const rim = ellipse(HX, HY, FLOOR.rx - inset, FLOOR.ry - inset, 0, 0, 2 * Math.PI, 120).slice(0, -1);
  let out = poly;
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length];
    const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const next = [];
    out.forEach((p, k) => {
      const q = out[(k + 1) % out.length];
      const [sp, sq] = [side(p), side(q)];
      if (sp >= 0) next.push(p);
      if (sp >= 0 !== sq >= 0) next.push([p[0] + ((q[0] - p[0]) * sp) / (sp - sq), p[1] + ((q[1] - p[1]) * sp) / (sp - sq)]);
    });
    out = next;
  });
  return out;
}

/** Round only the real corners of a polygon; points along a curve stay put. */
export function soften(poly, r) {
  const pts = poly.filter((p, i) => Math.hypot(p[0] - poly.at(i - 1)[0], p[1] - poly.at(i - 1)[1]) > 0.5);
  return pts.flatMap((p, i) => {
    const a = pts.at(i - 1);
    const b = pts[(i + 1) % pts.length];
    const [ia, ib] = [Math.hypot(a[0] - p[0], a[1] - p[1]), Math.hypot(b[0] - p[0], b[1] - p[1])];
    const cos = ((a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1])) / (ia * ib);
    if (cos < -0.85) return [p];
    const [ta, tb] = [Math.min(r / ia, 0.5), Math.min(r / ib, 0.5)];
    const s = [p[0] + (a[0] - p[0]) * ta, p[1] + (a[1] - p[1]) * ta];
    const e = [p[0] + (b[0] - p[0]) * tb, p[1] + (b[1] - p[1]) * tb];
    return Array.from({ length: 9 }, (_, k) => {
      const t = k / 8;
      return [0, 1].map((j) => (1 - t) ** 2 * s[j] + 2 * t * (1 - t) * p[j] + t * t * e[j]);
    });
  });
}

/** A crescent: heavy at the middle of its sweep, thin at both tips. */
export const crescent = (cx, cy, rx, ry, from, to, weight, steps = 48) => {
  const at = (side) => (_, i) => {
    const u = i / steps;
    const a = from + (to - from) * u;
    const w = 1.2 + (side * weight * Math.sin(Math.PI * u) ** 0.8) / 2 - (side < 0 ? 2.4 : 0);
    return [cx + (rx + w) * Math.cos(a), cy + (ry + w) * Math.sin(a)];
  };
  return [...Array.from({ length: steps + 1 }, at(1)), ...Array.from({ length: steps + 1 }, at(-1)).reverse()];
};

export const toPath = (pts) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
