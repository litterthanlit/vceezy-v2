const WT = "/home/user/vceezy-v2/.claude/worktrees/agent-afc30dec9e671f452";
const { CX, CY, brush, swell, arc, mirrorX, roundedPath, line } = await import(`${WT}/scripts/icons/morph-kit.mjs`);

/** Width profile: plateau of `max` with tapered ends over `tau` of the length. */
const plateau = (max, tau = 0.12, pow = 0.6, min = 0) => (s) => min + (max - min) * Math.min(1, s / tau, (1 - s) / tau) ** pow;
/** Solid disc as a closed outline. */
const disc = (c, r, a0 = 0, a1 = 360, steps = 96) => arc(c, r, a0, a1, steps).slice(0, -1);
/** Half disc (a0..a0+180) with the flat side slightly bulged to overlap its partner. */
const halfDisc = (c, r, a0, over = 6) => {
  const pts = arc(c, r, a0 - over, a0 + 180 + over, 80);
  return pts;
};
const C = [CX, CY];
const piece = (outline, origin = C, meta) => ({ outline, origin, ...(meta ? { meta } : {}) });
const ringPair = (c, r, w, seam = 0, over = 14, tau = 0.14) => {
  // two halves, seam at angle `seam` (deg from top), overlapping by `over` degrees
  const a = -90 + seam;
  const right = brush(arc(c, r, a - over, a + 180 + over), plateau(w, tau));
  const left = brush(arc(c, r, a + 180 - over, a + 360 + over), plateau(w, tau));
  return [left, right];
};

// A: front-on driver — basket ring, heavy surround, cone, dust cap
export function driver() {
  const p = new Array(8);
  const [fl, fr] = ringPair(C, 206, 14, 0, 8);
  const [sl, sr] = ringPair(C, 164, 48, 0, 14);
  const [cl, cr] = ringPair(C, 108, 16, 0, 8);
  p[0] = piece(fl); p[1] = piece(fr);
  p[2] = piece(sl); p[3] = piece(sr);
  p[4] = piece(cl); p[5] = piece(cr);
  p[6] = piece(halfDisc(C, 54, 90)); p[7] = piece(halfDisc(C, 54, -90));
  return p;
}

// A2: driver with swirl seams (brush ensō feel)
export function driverSwirl() {
  const p = new Array(8);
  const [fl, fr] = ringPair(C, 206, 14, 60, 10);
  const [sl, sr] = ringPair(C, 164, 50, 30, 22, 0.2);
  const [cl, cr] = ringPair(C, 108, 18, -20, 10);
  p[0] = piece(fl); p[1] = piece(fr);
  p[2] = piece(sl); p[3] = piece(sr);
  p[4] = piece(cl); p[5] = piece(cr);
  p[6] = piece(halfDisc(C, 54, 90 + 30)); p[7] = piece(halfDisc(C, 54, -90 + 30));
  return p;
}

// B: woofer + ripple rings (static snapshot of ripples mid-flight)
export function wooferRipples() {
  const p = new Array(8);
  const [sl, sr] = ringPair(C, 112, 44, 0, 14);
  const [r1l, r1r] = ringPair(C, 178, 20, 0, -24, 0.3);
  const [r2l, r2r] = ringPair(C, 244, 11, 0, -40, 0.4);
  p[6] = piece(halfDisc(C, 50, 90)); p[7] = piece(halfDisc(C, 50, -90));
  p[4] = piece(sl); p[5] = piece(sr);
  p[2] = piece(r1l); p[3] = piece(r1r);
  p[0] = piece(r2l); p[1] = piece(r2r);
  return p;
}

// B2: woofer + side blast arcs (sound going sideways, wide format)
export function wooferBlast() {
  const p = new Array(8);
  const [sl, sr] = ringPair(C, 118, 46, 0, 14);
  p[6] = piece(halfDisc(C, 52, 90)); p[7] = piece(halfDisc(C, 52, -90));
  p[4] = piece(sl); p[5] = piece(sr);
  const blast = (r, w, span) => brush(arc(C, r, -span, span), swell(w, 0, 0.6));
  p[3] = piece(blast(200, 34, 46)); p[2] = piece(mirrorX(blast(200, 34, 46), CX));
  p[1] = piece(blast(290, 26, 40)); p[0] = piece(mirrorX(blast(290, 26, 40), CX));
  return p;
}

// C: brush bass clef
export function clef() {
  const p = new Array(8);
  const cx = CX - 40;
  const cy = CY - 34;
  const head = [cx - 112, cy + 10];
  // spiral centreline from the head, over the top, down the right, tail to lower-left
  const pts = [];
  const N = 220;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const th = 172 + s * (500 - 172);
    const t2 = Math.max(0, (th - 330) / (500 - 330));
    const r = 112 + (250 - 112) * t2 ** 1.6;
    const a = (th * Math.PI) / 180;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  const width = (s) => {
    // thin-ish over the top, fattest on the right shoulder, long taper
    const peak = 0.5;
    const base = s < peak ? 30 + 36 * Math.sin((s / peak) * Math.PI / 2) ** 1.4 : 66 * Math.cos(((s - peak) / (1 - peak)) * Math.PI / 2) ** 0.8;
    return Math.max(0, base);
  };
  const seg = (s0, s1) => {
    const i0 = Math.round(s0 * N);
    const i1 = Math.round(s1 * N);
    const sub = pts.slice(i0, i1 + 1);
    return brush(sub, (u) => Math.max(1.5, width(s0 + (s1 - s0) * u)));
  };
  p[0] = piece(seg(0.0, 0.3));
  p[2] = piece(seg(0.26, 0.52));
  p[3] = piece(seg(0.48, 0.74));
  p[1] = piece(seg(0.7, 1.0));
  p[4] = piece(halfDisc(head, 44, 90, 4)); p[6] = piece(halfDisc(head, 44, -90, 4));
  p[5] = piece(disc([CX + 150, cy - 48], 25)); p[7] = piece(disc([CX + 150, cy + 66], 25));
  return p;
}

// D: studio monitor cabinet
export function monitor() {
  const p = new Array(8);
  const top = 100, bottom = 462, half = 150;
  const bracket = brush(roundedPath([[CX, top], [CX - half, top], [CX - half, bottom], [CX, bottom]], 56), swell(40, 0, 0.45));
  p[0] = piece(bracket); p[1] = piece(mirrorX(bracket, CX));
  const wc = [CX, CY + 64];
  const [wl, wr] = ringPair(wc, 98, 34, 0, 12);
  p[2] = piece(wl); p[3] = piece(wr);
  p[4] = piece(halfDisc(wc, 38, 90)); p[5] = piece(halfDisc(wc, 38, -90));
  const tc = [CX, CY - 106];
  const [tl, tr] = ringPair(tc, 34, 18, 0, 10);
  p[6] = piece(tl); p[7] = piece(tr);
  return p;
}

// F: radial burst — 8 brush arcs on a circle
export function burst() {
  const p = new Array(8);
  // angles chosen so each logo piece keeps its side
  const order = [180, 0, 225, 315, 135, 45, 270, 90];
  order.forEach((ang, i) => {
    p[i] = piece(brush(arc(C, 150, ang - 19, ang + 19), swell(54, 0, 0.6)));
  });
  return p;
}
