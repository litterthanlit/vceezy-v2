// Variant A — "Fretboard": four strings fanning slightly from a nut, two frets,
// one inlay dot. Reads as a bass neck seen from the front.
import { CX, CY, brush, line, swell, plateau, disc } from "./lib.mjs";

const NUT_X = 190;
const END_X = 1250;
const NUT_GAP = 72; // string spacing at the nut
const END_GAP = 100; // spacing at the right edge (neck widens)
const W = [18, 24, 31, 40]; // G D A E

const yAt = (k, x) => {
  const t = (x - NUT_X) / (END_X - NUT_X);
  const gap = NUT_GAP + (END_GAP - NUT_GAP) * t;
  return CY + (k - 1.5) * gap;
};

function strings(amp = [0, 0, 0, 0]) {
  return [0, 1, 2, 3].map((k) => {
    const a = [NUT_X - 30, yAt(k, NUT_X - 30)];
    const b = [END_X, yAt(k, END_X)];
    return brush(line(a, b, 200), (s) => plateau(W[k], 0.05)(s) + amp[k] * Math.sin(Math.PI * s));
  });
}

function pieces() {
  const [g, d, a, e] = strings();
  const nut = brush(line([NUT_X, CY - 175], [NUT_X, CY + 175]), plateau(46, 0.18, 0.6));
  const fret = (x, w) => brush(line([x, yAt(0, x) - 50], [x, yAt(3, x) + 50]), swell(w, 0, 0.35));
  const f1 = fret(560, 22);
  const f2 = fret(900, 22);
  const dot = disc([730, CY], 26);
  const P = new Array(8);
  P[0] = { outline: e, origin: [CX, yAt(3, CX)] }; // L0
  P[1] = { outline: a, origin: [CX, yAt(2, CX)] }; // R0
  P[2] = { outline: d, origin: [CX, yAt(1, CX)] }; // L1
  P[3] = { outline: g, origin: [CX, yAt(0, CX)] }; // R1
  P[4] = { outline: nut, origin: [NUT_X, CY] }; // L2
  P[5] = { outline: f2, origin: [900, CY] }; // R2
  P[6] = { outline: f1, origin: [560, CY] }; // L3
  P[7] = { outline: dot, origin: [730, CY] }; // R3
  return P;
}

export default { pieces };
