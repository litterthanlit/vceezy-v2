// Tiny orthographic 3D helper: circles on the speaker axis, viewed at yaw/pitch/roll.
// Speaker space: axis = +z (out of the face, toward the viewer at rest), y down, x right.
const RAD = Math.PI / 180;

export function makeView({ yaw = 0, pitch = 0, roll = 0, scale = 1, centre = [667, 281.5] } = {}) {
  const [cy, sy] = [Math.cos(yaw * RAD), Math.sin(yaw * RAD)];
  const [cp, sp] = [Math.cos(pitch * RAD), Math.sin(pitch * RAD)];
  const [cr, sr] = [Math.cos(roll * RAD), Math.sin(roll * RAD)];
  // rotate about y (yaw: + turns the face to the screen-left), then x (pitch: + tilts the face up), then roll in screen plane
  const rot = ([x, y, z]) => {
    let X = x * cy + z * sy * -1;
    let Z = x * sy + z * cy;
    let Y = y;
    const Y2 = Y * cp + Z * sp * -1;
    const Z2 = Y * sp + Z * cp;
    Y = Y2;
    Z = Z2;
    return [X * cr - Y * sr, X * sr + Y * cr, Z];
  };
  const P = (p) => {
    const [x, y, z] = rot(p);
    return [centre[0] + x * scale, centre[1] + y * scale, z];
  };
  /** Projected circle of radius r at depth z, param angle a0→a1 degrees (speaker space, 0 = +x). */
  const circle = (r, z, a0 = 0, a1 = 360, steps = 200, off = [0, 0]) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = (a0 + ((a1 - a0) * i) / steps) * RAD;
      return P([off[0] + r * Math.cos(t), off[1] + r * Math.sin(t), z]).slice(0, 2);
    });
  /** Projected axis direction (screen) for +z. */
  const axis = () => {
    const a = P([0, 0, 0]);
    const b = P([0, 0, 1]);
    return [b[0] - a[0], b[1] - a[1]];
  };
  /** Param angles (deg) where the circle's screen tangent is parallel to the projected axis: silhouette points of a cylinder/cone. */
  const silhouette = () => {
    const ax = axis();
    const out = [];
    let prev = null;
    for (let d = 0; d <= 360; d += 0.25) {
      const t = d * RAD;
      const a = P([Math.cos(t), Math.sin(t), 0]);
      const b = P([Math.cos(t + 0.001), Math.sin(t + 0.001), 0]);
      const cr2 = (b[0] - a[0]) * ax[1] - (b[1] - a[1]) * ax[0];
      if (prev !== null && Math.sign(cr2) !== Math.sign(prev)) out.push(d);
      prev = cr2;
    }
    return out;
  };
  return { P: (p) => P(p).slice(0, 2), circle, axis, silhouette, rot };
}

/**
 * Split the rim circle at its two silhouette angles. near = the half on the
 * face side (toward +axis on screen), far = the half on the body side.
 * Each is [a0, a1] with a0 < a1 (degrees, speaker space).
 */
export function halves(v) {
  const s = v.silhouette().sort((a, b) => a - b);
  const A = [s[0], s[1]];
  const B = [s[1], s[0] + 360];
  const ax = v.axis();
  const c0 = v.P([0, 0, 0]);
  const at = (d) => v.P([Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180), 0]);
  const dot = (a) => {
    const p = at((a[0] + a[1]) / 2);
    return (p[0] - c0[0]) * ax[0] + (p[1] - c0[1]) * ax[1];
  };
  return dot(A) > dot(B) ? { near: A, far: B } : { near: B, far: A };
}
