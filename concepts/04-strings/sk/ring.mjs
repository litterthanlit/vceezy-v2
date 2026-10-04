// generic: strings spec → pieces. spec: list of {y, w, amps:[...], ws:[...]} top→bottom, pieces assigned in given logo order
import { CX, brush, swell, plateau, bent } from "../lib.mjs";
export function make({ X0 = 96, X1 = 1244, strings, order, pw = 0.5 }) {
  const all = [];
  strings.forEach((st, k) => {
    st.amps.forEach((a, j) => {
      const w = st.ws[j];
      const c = bent([X0, st.y], [X1, st.y], (s) => a * Math.sin(Math.PI * s));
      const prof = a === 0 && st.amps.length === 1 ? plateau(w, 0.035) : swell(w, 0, pw);
      all.push({ outline: brush(c, prof), origin: [CX, st.y], meta: { string: k, amp: a } });
    });
  });
  if (all.length !== 8) throw new Error("need 8, got " + all.length);
  const P = new Array(8);
  order.forEach((logoIdx, j) => (P[logoIdx] = all[j]));
  return P;
}
