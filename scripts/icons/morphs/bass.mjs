import { CX, CY, logoOutlines } from "../morph-kit.mjs";

/**
 * Bass: the logo itself, with a woofer in its middle — ((( ◉ ))).
 *
 *   L0 R0, L1 R1, L2 R2  stay exactly the logo's own crescents: three waves per
 *                        side, curved like the mark. The runtime pulses them
 *                        outward and ripples them on every kick.
 *   L3                   curls round into the ROLL: one brush stroke (an
 *                        ensō) round the cone, its needle ends either side
 *                        of a small gap on the lit upper-left, hairline
 *                        there and swelling to a shadow belly lower-right.
 *   R3                   rounds into the DUST CAP: a solid dot in the middle
 *                        of the cone, nudged toward the light.
 *
 * The roll is sized to sit inside the L2/R2 opening with the logo's own
 * breathing room: its outer edge stays about as far from the L2/R2 tips as
 * L3/R3 sit from them in the logo.
 *
 * Everything here is the REST pose. The runtime behaviour
 * (src/components/icons/morphs/bass.ts) regenerates the live pose every frame
 * by mapping these rest points through the hold state (cone push, jolt, wave
 * pulse, light swing) and owns the transit. Every number it needs rides along
 * in each piece's `meta`, so the look is tuned here only. The runtime mirrors
 * the formulas marked below (stroke envelope, roll weight) and checks in
 * development that its mapping reproduces these outlines at rest.
 */

const C = [CX, CY];
const D = Math.PI / 180;
const polar = (r, deg, c = C) => [c[0] + r * Math.cos(deg * D), c[1] + r * Math.sin(deg * D)];

// ---- look ----------------------------------------------------------------

const ROLL = {
  R: 114, // outer edge radius: the L2/R2 tips are ~145 from the centre, so ~35 of air (the logo's own L3–L2 gap)
  w: [10, 44], // brush weight: lit side → shadow side (cosine blend)
  light: 225, // light direction (deg, screen space): upper-left
  gapAt: 232, // where the stroke's two needles face each other (deg): at the light
  gap: 14, // ...this far apart (deg)
  tipLen: 62, // needle taper length (deg)
  tipPow: 0.85,
};

/** Dust cap radius, and how far it sits toward the light (× half the roll's weight range). */
const CAP = { r: 30, shift: 0.55 };

/**
 * The logo's own L3 crescent as a half ellipse (measured): apex 191 from the
 * centre, semi-axes 171 × 80, half-span 90°, belly 73 (profile pow 0.7). The
 * transit starts the roll from this shape and rounds it out into the ring;
 * `reach` is how far (deg) the closing needles overshoot their mark.
 */
const PROTO = { X: 191, rx: 171, ry: 80, h: 90, W: 73, pow: 0.7, reach: 12 };

// ---- geometry -----------------------------------------------------------------

/** Roll weight at angle deg (mirrored by the runtime). */
const rollW = (deg, light, [w0, w1]) => w0 + ((w1 - w0) * (1 - Math.cos((deg - light) * D))) / 2;

/** The stroke runs S → E, clockwise on screen, leaving `gap` degrees open at gapAt. */
const span = (rg) => [rg.gapAt + rg.gap / 2, rg.gapAt + 360 - rg.gap / 2];

/** Stroke envelope (0..1) at angle a: needles at both ends (mirrored by the runtime). */
function envAt(a, rg) {
  const [S, E] = span(rg);
  const needle = (d) => Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, d) / rg.tipLen)) ** rg.tipPow;
  return Math.min(needle(a - S), needle(E - a));
}

function roll(rg, steps = 600) {
  const [S, E] = span(rg);
  const out = [];
  const inn = [];
  for (let i = 0; i <= steps; i++) {
    const a = S + ((E - S) * i) / steps;
    out.push(polar(rg.R, a));
    inn.push(polar(rg.R - rollW(a, rg.light, rg.w) * envAt(a, rg), a));
  }
  return [...out, ...inn.reverse()];
}

/**
 * Where a roll point starts its transit: the same spot along and across the
 * stroke, on the proto crescent. The build lines the roll's points up with
 * the logo's L3 by these, so its needles start on L3's tips.
 */
function onProto([x, y]) {
  const [S, E] = span(ROLL);
  let a = S + ((((Math.atan2(y - CY, x - CX) / D - S) % 360) + 360) % 360);
  if (a > E) a = a - E < S + 360 - a ? E : S;
  const sa = (a - S) / (E - S);
  const w = rollW(a, ROLL.light, ROLL.w) * envAt(a, ROLL);
  const fa = w > 1e-6 ? Math.min(1, Math.max(0, (ROLL.R - Math.hypot(x - CX, y - CY)) / w)) : 0;
  const fw = fa * PROTO.W * Math.sin(Math.PI * sa) ** PROTO.pow;
  const ph = (sa - 0.5) * 2 * PROTO.h * D;
  // the proto sits on the left (side 180°): its axis points away from the centre
  return [CX - (PROTO.X - PROTO.rx) - (PROTO.rx - fw) * Math.cos(ph), CY - (PROTO.ry - (fw * PROTO.ry) / PROTO.rx) * Math.sin(ph)];
}

/** Cap centre: nudged toward the light by a share of the roll's weight range. */
const capCentre = () => polar(((ROLL.w[1] - ROLL.w[0]) / 2) * CAP.shift, ROLL.light);

const disc = (c, r, n = 240) => Array.from({ length: n }, (_, i) => polar(r, (360 * i) / n, c));

// ---- pieces ------------------------------------------------------------------------

export default function bass() {
  const logo = logoOutlines();
  // slot 0 = innermost wave (L2/R2) … 2 = outermost (L0/R0): the kick ripples out through them in that order.
  const wave = (i) => ({ outline: logo[i], origin: C, meta: { role: "wave", slot: 2 - (i >> 1) } });

  const cc = capCentre();
  return [
    wave(0), // L0
    wave(1), // R0
    wave(2), // L1
    wave(3), // R1
    wave(4), // L2
    wave(5), // R2
    {
      // L3 → the roll
      outline: roll(ROLL),
      alignBy: (pts) => pts.map(onProto),
      origin: C,
      meta: {
        role: "roll",
        ...ROLL,
        span: span(ROLL),
        side: 180, // where the logo crescent it grows from sits
        proto: [PROTO.X, PROTO.rx, PROTO.ry, PROTO.h, PROTO.W, PROTO.pow, PROTO.reach],
      },
    },
    {
      // R3 → the dust cap
      outline: disc(cc, CAP.r),
      origin: cc,
      meta: { role: "cap", shift: CAP.shift, w: ROLL.w, light: ROLL.light },
    },
  ];
}
