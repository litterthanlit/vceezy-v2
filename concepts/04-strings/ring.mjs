// generic: strings spec → pieces. spec: list of {y, amps:[...], ws:[...], pw?} top→bottom
import { CX, brush, swell, bent } from "./lib.mjs";
/** smooth string profile: pointed tips (linear), smoothstep into a gently swelled body */
export const strW = (max, tau = 0.1, belly = 0.08) => (s) => {
  const t = Math.min(1, s / tau, (1 - s) / tau);
  const ss = Math.sqrt(3 * t * t - 2 * t * t * t);
  return max * ss * (1 - belly + belly * Math.sin(Math.PI * s));
};
export function make({ X0 = 96, X1 = 1244, strings, order, pw = 0.5 }) {
  const all = [];
  strings.forEach((st, k) => {
    st.amps.forEach((a, j) => {
      const w = st.ws[j];
      const c = bent([X0, st.y], [X1, st.y], (s) => a * Math.sin(Math.PI * s));
      const prof = st.amps.length === 1 ? strW(w) : swell(w, 0, st.pw?.[j] ?? pw);
      all.push({ outline: brush(c, prof), origin: [CX, st.y], meta: { string: k, amp: a } });
    });
  });
  if (all.length !== 8) throw new Error("need 8, got " + all.length);
  const P = new Array(8);
  order.forEach((logoIdx, j) => (P[logoIdx] = all[j]));
  return P;
}
