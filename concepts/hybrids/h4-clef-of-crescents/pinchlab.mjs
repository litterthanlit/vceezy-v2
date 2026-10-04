import { makeClef } from "./core.mjs";
const base = (pinch) => makeClef({
  pinch,
  spine: [{ role: "neck", a: 0, b: 1.62 }, { role: "top", a: 1.62, b: 3.0 }, { role: "descent", a: 3.0, b: 4.8 }, { role: "tail", a: 4.8, b: 7.35 }],
  echoes: [],
  order: ["head", "top", "descent", "tail", "dotHi", "dotLo", "head", "head"],
});
const V = [
  ["A cur", { s: 1.62, gap: 0.07, out: 0.75, in: 0.85, pow: 0.62 }],
  ["B blunt", { s: 1.62, gap: 0.1, out: 0.45, in: 0.5, pow: 0.5 }],
  ["C blunter", { s: 1.66, gap: 0.12, out: 0.36, in: 0.42, pow: 0.42 }],
  ["D touch", { s: 1.62, gap: 0.0, out: 0.5, in: 0.55, pow: 0.55 }],
];
export default { pieces: () => base(V[0][1]).build({}), poses: () => V.map(([l, p]) => ({ label: l, pieces: base(p).build({}) })) };
