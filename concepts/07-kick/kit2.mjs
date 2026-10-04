// Parametric kick builder used by the iterations.
import { brush, line, swell, plateau, lopsided, ellArc, arc, transform, movePiece } from "./lib.mjs";

const rot = (p, o, deg) => transform([p], { origin: o, rotate: deg })[0];

/** Straight mallet: tapered shaft from p0 swelling into a round ball (radius rb) at p1. */
export function mallet(p0, p1, rb, shaftW, taper = 0.3) {
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const u = [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L];
  const end = [p1[0] + u[0] * rb, p1[1] + u[1] * rb];
  const tot = L + rb;
  return brush(line(p0, end, 700), (s) => {
    const d = s * tot;
    const shaft = shaftW * Math.sin((Math.PI / 2) * Math.min(1, d / (tot * taper))) ** 0.7;
    const db = d - L;
    const ball = Math.abs(db) < rb ? 2 * Math.sqrt(rb * rb - db * db) : 0;
    return Math.max(d < L ? shaft : 0, ball);
  });
}

export const DEF = {
  F: [770, 250], // front (resonant) head centre
  depth: 290, // F.x - B.x
  RX: 112,
  RY: 200,
  hoopW: 46,
  shellW: 54,
  shellPow: 0.42,
  railW: null, // set for parallel rails (constant width), arc swells to shellW
  tipLen: 60,
  spurW: 36,
  spurs: [
    [124, [655, 568]],
    [60, [930, 568]],
  ],
  beaterGap: 14,
  ballR: 40,
  shaftW: 18,
  pivotDrop: 290, // beater pivot below ball
  pivotLean: -30, // pivot x offset from ball (negative = further from drum)
  mode: "waves", // "waves" (two boom waves) | "pedal" (footboard + one wave)
  waves: [
    { r: 150, w: 40, span: 50 },
    { r: 228, w: 46, span: 46 },
  ],
  waveC: null, // defaults to F shifted left
};

export function buildKick(o = {}, m = {}) {
  const P = { ...DEF, ...o };
  const { F, RX, RY } = P;
  const B = [F[0] - P.depth, F[1]];
  const head = m.head ?? 0;
  const rx = RX * (1 + head);

  const shellPath = [
    ...line([F[0] - 4, B[1] - RY], [B[0], B[1] - RY], 80).slice(0, -1),
    ...ellArc(B, RX, RY, 270, 90, 220).slice(0, -1),
    ...line([B[0], B[1] + RY], [F[0] - 4, B[1] + RY], 80),
  ];
  const railLen = P.depth - 4;
  const arcLen = Math.PI * Math.sqrt((RX * RX + RY * RY) / 2);
  const total = 2 * railLen + arcLen;
  const Wr = P.railW ?? P.shellW;
  const shellProfile = (s) => {
    const d = s * total;
    const e = Math.min(d, total - d);
    if (e < railLen) return Wr * Math.min(1, e / P.tipLen) ** 0.55;
    const t = (d - railLen) / arcLen;
    return Wr + (P.shellW - Wr) * Math.sin(Math.PI * t) ** P.shellPow;
  };
  const shell = brush(shellPath, P.railW ? shellProfile : swell(P.shellW, 0, P.shellPow));
  const front = (side) => brush(ellArc(F, rx, RY, side - 90 - 20, side + 90 + 20, 180), plateau(P.hoopW, 0.06));
  const spur = ([a, to]) => {
    const t = (a * Math.PI) / 180;
    const from = [F[0] + (rx - 4) * Math.cos(t), F[1] + (RY - 4) * Math.sin(t)];
    const dx = to[0] - F[0];
    return brush(line(from, [F[0] + dx * (1 + head * 0.5), to[1]], 80), lopsided(P.spurW, 0.16, 0.6, 0.85));
  };

  // Beater: ball rests just off the back hoop at mid height.
  const ball0 = [B[0] - RX - P.shellW / 2 - P.beaterGap - P.ballR, B[1] + 6];
  const pivot = [ball0[0] + P.pivotLean, ball0[1] + P.pivotDrop];
  const ball = rot(ball0, pivot, (m.beater ?? 0) + (P.beaterRest ?? 0));
  const beater = mallet(pivot, ball, P.ballR, P.shaftW, P.shaftTaper ?? 0.3);

  const wc = P.waveC ?? [F[0] - 40, F[1]];
  const waveOut = m.wave ?? 0;
  const waveScale = m.waveS ?? 1;
  const mkWave = ({ r, w, span }, k) =>
    brush(arc([wc[0] + waveOut * (1 + k * 0.5), wc[1]], r * waveScale * (1 + k * 0.1 * (waveScale - 1)), -span, span, 140), swell(w * (m.waveW ?? 1), 0, 0.6));

  const pieces = new Array(8);
  const [iShell, iBeater] = P.swapL01 ? [2, 0] : [0, 2];
  pieces[iShell] = { outline: shell, origin: F, meta: { role: "shell" } };
  pieces[iBeater] = { outline: beater, origin: pivot, meta: { role: "beater" } };
  pieces[4] = { outline: spur(P.spurs[0]), origin: F, meta: { role: "spur" } }; // L2
  pieces[6] = { outline: front(180), origin: F, meta: { role: "hoop" } }; // L3
  pieces[5] = { outline: front(0), origin: F, meta: { role: "hoop" } }; // R2
  if (P.mode === "waves") {
    pieces[7] = { outline: spur(P.spurs[1]), origin: F, meta: { role: "spur" } }; // R3
    pieces[3] = { outline: mkWave(P.waves[0], 0), origin: wc, meta: { role: "wave" } }; // R1
    pieces[1] = { outline: mkWave(P.waves[1], 1), origin: wc, meta: { role: "wave" } }; // R0
  } else {
    pieces[7] = { outline: spur(P.spurs[1]), origin: F, meta: { role: "spur" } };
    pieces[1] = { outline: mkWave(P.waves[0], 0), origin: wc, meta: { role: "wave" } };
    const toe = [pivot[0] + 8, pivot[1] + 4];
    const heel = rot([toe[0] - 175, 572], toe, m.foot ?? 0);
    pieces[3] = { outline: brush(line(heel, toe, 80), lopsided(30, 0.75, 0.7, 0.5)), origin: toe, meta: { role: "foot" } };
  }

  // Body moves (drum jumps / tilts / squash-stretches); the pedal stays planted.
  const bodyIdx = pieces.map((p, i) => i).filter((i) => !["beater", "foot", "wave"].includes(pieces[i].meta.role));
  const sq = m.squash ?? 1;
  const st = m.stretch ?? 1;
  for (const i of bodyIdx) {
    pieces[i] = movePiece(pieces[i], { origin: [B[0] - RX, 568], rotate: m.tilt ?? 0, scaleY: sq, scaleX: st, dy: -(m.jump ?? 0), dx: m.shove ?? 0 });
  }
  if (m.waveTilt) for (const i of [1, 3]) if (pieces[i].meta.role === "wave") pieces[i] = movePiece(pieces[i], { origin: [B[0] - RX, 568], rotate: m.waveTilt, dy: -(m.jump ?? 0) });
  return pieces;
}
