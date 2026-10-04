// Variant C — side profile: the kick as ( ) heads on two shell rails, a spur
// at the front, the pedal + beater at the back, and one boom wave ahead.
import { brush, line, swell, lopsided, ellArc, quad, movePieces, movePiece } from "./lib.mjs";
import { mallet } from "./variant-b.mjs";

const XB = 610; // batter head
const XF = 925; // resonant head
const YC = 262;
const HH = 212; // hoop half height

function build({ bulge = 0, dy = 0, beaterRot = 0, footRot = 0, wave = 0 } = {}) {
  const head = (x, dir, b) => brush(quad([x, YC - HH], [x + dir * (34 + b), YC], [x, YC + HH], 120), swell(50, 0, 0.55));
  const rail = (y) => brush(line([XB + 4, y], [XF - 4, y]), swell(28, 0, 0.35));
  const pivot = [520, 528];
  const a = (beaterRot * Math.PI) / 180;
  const top = [548, 268];
  const v = [top[0] - pivot[0], top[1] - pivot[1]];
  const ball = [pivot[0] + v[0] * Math.cos(a) - v[1] * Math.sin(a), pivot[1] + v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  const foot = movePiece({ outline: brush(line([300, 566], [528, 520]), lopsided(30, 0.7, 0.8, 0.5)), origin: [528, 520] }, { origin: [528, 520], rotate: footRot });
  const wx = 1010 + wave * 130;
  const pieces = new Array(8);
  pieces[0] = foot; // L0
  pieces[2] = { outline: mallet(pivot, ball, 38, 16), origin: pivot }; // L1
  pieces[4] = { outline: head(XB, -1, bulge), origin: [XB, YC] }; // L2
  pieces[6] = { outline: rail(YC - HH + 22), origin: [XB, YC] }; // L3
  pieces[7] = { outline: rail(YC + HH - 22), origin: [XB, YC] }; // R3
  pieces[5] = { outline: head(XF, 1, bulge), origin: [XF, YC] }; // R2
  pieces[3] = { outline: brush(line([900, 430], [1010, 568], 80), lopsided(32, 0.2, 0.6, 0.9)), origin: [XF, YC] }; // R1
  pieces[1] = { outline: brush(ellArc([wx - 120, YC], 120, 150 + wave * 40, -60, 60, 120), swell(36, 0, 0.6)), origin: [wx, YC] }; // R0
  return dy ? pieces.map((p, i) => (i === 0 ? p : movePiece(p, { dy }))) : pieces;
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "wind-up", pieces: build({ beaterRot: -32, footRot: -10 }) },
    { label: "kick", pieces: build({ bulge: 40, dy: -26, beaterRot: 4, footRot: 6, wave: 1 }) },
    { label: "rebound", pieces: build({ bulge: -14, beaterRot: -6, wave: 1.6 }) },
  ],
};
