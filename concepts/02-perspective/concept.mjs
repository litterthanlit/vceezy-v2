/**
 * BASS — "Subwoofer in 3/4 perspective".
 *
 * A woofer turned three-quarters to the left: a heavy brush lip on the near
 * side, a thin far lip, the cone receding in two brush ridges to an
 * off-centre dust cap, the magnet can tucked behind (separated by a hairline
 * of negative space), and two pressure fronts fired out of the face. The air
 * rings are true perspective circles in planes parallel to the face, so the
 * whole mark shares one 3D axis.
 *
 * Built in a tiny orthographic 3D space (speaker axis +z out of the face),
 * viewed at angle ALPHA from the axis, with the projected axis pointing BETA
 * on screen (deg clockwise, 180 = left).
 *
 * Hold motion (POSES): inhale (cone sucked deep, air drawn back to slivers at
 * the lip) → KICK (cap punches out, ridges swallowed by the stretched
 * surround, driver swells and recoils, air blasted out fat) → rebound (fronts
 * keep flying and thin out). Every pose is the same 3D model with different
 * push / grow / recoil / air, so the runtime can drive it continuously.
 *
 * Transit: the logo turns three-quarters in space and its layers parallax
 * apart along the speaker axis — the left waves slide out front as the air,
 * the right waves fold into the driver.
 */
import { brush, CX, CY } from "/home/user/vceezy-v2/scripts/icons/morph-kit.mjs";

const RAD = Math.PI / 180;

// ---- look ------------------------------------------------------------------
export const DEFAULTS = {
  alpha: 46, // how far the face is turned from the viewer
  beta: 186, // screen direction the face points (180 = left, >180 = a touch up-left)
  R: 224, // rim radius
  lipNear: 62, // brush widths
  lipFar: 28,
  ridge1: 28,
  ridge2: 16,
  wave1: 40,
  wave2: 32,
  pinch: 1.5, // degrees of hairline where the rim tips meet
  gap: 6, // hairline of negative space between the far lip and the magnet can (px)
};

// ---- geometry helpers --------------------------------------------------------
/** Swell with pointed tips; peak at s = peak. */
const swellAt = (max, peak = 0.5, power = 0.6) => (s) => {
  const u = s < peak ? (0.5 * s) / peak : 0.5 + (0.5 * (s - peak)) / (1 - peak);
  return max * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** power;
};

function makeView(alpha, beta, scale, centre) {
  const ca = Math.cos(alpha * RAD);
  const sa = Math.sin(alpha * RAD);
  const roll = (beta - 180) * RAD;
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  // yaw by alpha (face turns screen-left), then roll in the screen plane
  const P = ([x, y, z]) => {
    const X = x * ca - z * sa;
    const Y = y;
    return [centre[0] + scale * (X * cr - Y * sr), centre[1] + scale * (X * sr + Y * cr)];
  };
  const circle = (r, z, a0, a1, steps = 200) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = (a0 + ((a1 - a0) * i) / steps) * RAD;
      return P([r * Math.cos(t), r * Math.sin(t), z]);
    });
  // The rim's silhouette angles for a yawed view are straight up/down in speaker space (90°/270°).
  // near half (face side, +axis on screen) = 90..270 through 180; far half = -90..90 through 0.
  const near = [90, 270];
  const far = [-90, 90];
  /** Screen point -> speaker-plane (x, y) at depth z (inverse of P on that plane). */
  const unproject = ([qx, qy], z) => {
    const o = P([0, 0, z]);
    const ex = P([1, 0, z]);
    const ey = P([0, 1, z]);
    const a = [ex[0] - o[0], ex[1] - o[1]];
    const b = [ey[0] - o[0], ey[1] - o[1]];
    const d = [qx - o[0], qy - o[1]];
    const det = a[0] * b[1] - a[1] * b[0];
    return [(d[0] * b[1] - d[1] * b[0]) / det, (a[0] * d[1] - a[1] * d[0]) / det];
  };
  return { P, circle, near, far, unproject, foreshorten: ca };
}

/**
 * Outline minus the (projected) disc of radius rc on the plane at depth z:
 * runs of the outline inside the disc are replaced by the disc's own edge
 * between the crossing points, so the cut follows the rim exactly.
 */
function subtractDisc(poly, rc, z, v) {
  const plane = (q) => v.unproject(q, z);
  const inside = (q) => Math.hypot(...plane(q)) < rc;
  const cross = (a, b) => {
    let lo = 0;
    let hi = 1;
    const ia = inside(a);
    for (let k = 0; k < 30; k++) {
      const m = (lo + hi) / 2;
      const q = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
      if (inside(q) === ia) lo = m;
      else hi = m;
    }
    return [a[0] + (b[0] - a[0]) * hi, a[1] + (b[1] - a[1]) * hi];
  };
  const ang = (q) => Math.atan2(plane(q)[1], plane(q)[0]);
  const n = poly.length;
  let start = poly.findIndex((q) => !inside(q));
  if (start < 0) return poly;
  const out = [];
  let entry = null;
  for (let k = 0; k <= n; k++) {
    const a = poly[(start + k) % n];
    const b = poly[(start + k + 1) % n];
    const ia = inside(a);
    const ib = inside(b);
    if (!ia) out.push(a);
    if (!ia && ib) entry = cross(a, b);
    if (ia && !ib && entry) {
      const exit = cross(a, b);
      let t0 = ang(entry);
      let t1 = ang(exit);
      let d = t1 - t0;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      for (let j = 0; j <= 60; j++) {
        const t = t0 + (d * j) / 60;
        out.push(v.P([rc * Math.cos(t), rc * Math.sin(t), z]));
      }
      entry = null;
    }
  }
  return out;
}

// ---- the driver --------------------------------------------------------------
/**
 * push   cone excursion along the axis (+ = out of the face)
 * grow   overall scale pulse
 * recoil whole driver shifts along its axis (− = kicked back)
 * air    pressure fronts travel (+ = further out, bigger)
 * airW   pressure-front weight multiplier
 */
export function build(opts = {}, centre = null) {
  const o = { ...DEFAULTS, ...opts };
  const { push = 0, grow = 1, recoil = 0, air = 0, airW = 1 } = o;
  const v = makeView(o.alpha, o.beta, o.R * grow, centre ?? [CX, CY]);
  const zr = recoil;
  const arcOn = (r, z, [a0, a1], trim = 0, zOff = zr) => v.circle(r, z + zOff, a0 + trim, a1 - trim);

  // Rim: a near "(" and a far ")" whose pointed tips meet, with a hairline,
  // at the silhouette points — the logo's own crescent pair, seen in perspective.
  const lipNear = brush(arcOn(1, 0, v.near, o.pinch), swellAt(o.lipNear * (1 + Math.max(push, 0) * 0.3), 0.5, 0.55));
  const lipFar = brush(arcOn(1, 0, v.far, o.pinch), swellAt(o.lipFar, 0.5, 0.5));
  // Cone ridges. On a hit the cone flattens: the ridges are stretched out into
  // the lip (the surround swallows them) so the punched-out cap reads clean.
  const k = Math.min(Math.max(push / 0.72, 0), 1);
  const lerpK = (a, b) => a + (b - a) * k;
  const ridge1 = brush(arcOn(lerpK(0.65, 0.97), lerpK(push * 0.25, 0), v.near, lerpK(20, 26)), swellAt(o.ridge1 * lerpK(1, 0.8), 0.5, 0.6));
  const ridge2 = brush(arcOn(lerpK(0.46, 0.96), lerpK(-0.12 + push * 0.55, 0), v.near, lerpK(32, 34)), swellAt(o.ridge2 * lerpK(1, 0.8), 0.5, 0.6));
  const zc = -0.27 + push * 0.55;
  const cap = v.circle(0.3 * (1 + Math.max(push, 0) * 0.5), zc + zr, 0, 360, 220).slice(0, -1);

  // Magnet can: back cylinder, clipped so a hairline of negative space parts it from the far lip.
  const rM = 0.54;
  const rawMag = [...v.circle(rM, -0.5 + zr, v.far[0], v.far[1], 160), ...v.circle(rM, -1.0 + zr, v.far[1], v.far[0], 160)];
  const clipR = 1 + (o.lipFar / 2 + o.gap) / (o.R * grow * v.foreshorten);
  const mag = subtractDisc(rawMag, clipR, zr, v);

  // Pressure fronts: rings in front of the face, travelling along the axis.
  // As they travel they grow, but their arcs shorten so they never outgrow the frame.
  const fly = Math.max(air, 0);
  const wave1 = brush(arcOn(1.08 + air * 0.26, 0.6 + air * 0.55, v.near, 36 + fly * 16, 0), swellAt(o.wave1 * airW, 0.5, 0.6));
  const wave2 = brush(arcOn(1.22 + air * 0.36, 1.18 + air * 0.95, v.near, 46 + fly * 22, 0), swellAt(o.wave2 * airW, 0.5, 0.6));

  return { wave2, mag, wave1, lipFar, lipNear, cap, ridge1, ridge2 };
}

/** Logo order [L0, R0, L1, R1, L2, R2, L3, R3]: left logo waves stay waves; right ones fold into the driver. */
const ORDER = ["wave2", "mag", "wave1", "lipFar", "lipNear", "cap", "ridge1", "ridge2"];

/** Centre the rest pose's bounding box on the logo centre; poses reuse the same placement. */
function placement(opts) {
  const rest = build(opts, [0, 0]);
  const all = Object.values(rest).flat();
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  return [CX - (Math.min(...xs) + Math.max(...xs)) / 2, CY - (Math.min(...ys) + Math.max(...ys)) / 2];
}

export function pieces(opts = {}, base = {}) {
  const c = placement(base);
  const parts = build({ ...base, ...opts }, c);
  return ORDER.map((k) => ({ outline: parts[k], origin: c, meta: { role: k } }));
}

// ---- hold motion ---------------------------------------------------------------
export const POSES = {
  rest: {},
  // anticipation: cone sucked deep, the air drawn back into thin slivers at the lip
  inhale: { push: -0.22, grow: 0.94, recoil: 0.05, air: -0.32, airW: 0.45 },
  // the hit: cap punches out past the lip, driver swells and kicks back, air blasted out fat
  kick: { push: 0.72, grow: 1.12, recoil: -0.14, air: 0.5, airW: 1.35 },
  // follow-through: cone overshoots inward, the fronts keep flying and thin out
  rebound: { push: -0.08, grow: 0.99, air: 1.0, airW: 0.55 },
};

// ---- transit: the logo turns three-quarters in space ------------------------------
// The flat logo is treated as layers on the speaker axis (waves in front, cap
// and magnet behind). As the view swings from face-on to 3/4, the layers
// parallax apart — the waves slide out front, the magnet falls in behind — and
// each crescent settles into its part. At p = 0 it is exactly the logo.
const S = placement({}); // rim centre = view centre
const smooth = (t) => t * t * (3 - 2 * t);
const DEPTH = { wave2: 1.1, wave1: 0.6, lipNear: 0, lipFar: 0, ridge1: -0.1, ridge2: -0.2, cap: -0.32, mag: -0.8 };
export function transit(p, logoPts, targetPts, i) {
  const e = smooth(p);
  const w = smooth(Math.min(Math.max((p - 0.18) / 0.82, 0), 1));
  const a = DEFAULTS.alpha * e * RAD;
  const r = (DEFAULTS.beta - 180) * e * RAD;
  const z = DEPTH[ORDER[i]] * DEFAULTS.R;
  const [ca, sa, cr, sr] = [Math.cos(a), Math.sin(a), Math.cos(r), Math.sin(r)];
  const T = [(S[0] - CX) * e, (S[1] - CY) * e];
  return logoPts.map(([x, y], k) => {
    const X = (x - CX) * ca - z * sa;
    const Y = y - CY;
    const lx = CX + T[0] + X * cr - Y * sr;
    const ly = CY + T[1] + X * sr + Y * cr;
    return [lx + (targetPts[k][0] - lx) * w, ly + (targetPts[k][1] - ly) * w];
  });
}

export default {
  pieces: () => pieces(),
  poses: () => [
    { label: "rest", pieces: pieces(POSES.rest) },
    { label: "inhale", pieces: pieces(POSES.inhale) },
    { label: "KICK", pieces: pieces(POSES.kick) },
    { label: "rebound", pieces: pieces(POSES.rebound) },
  ],
  transit,
};
