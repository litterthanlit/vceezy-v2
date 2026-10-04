// Variant A — "Woofer profile": side-view driver (magnet block + cone chevron)
// firing six concentric pressure fronts, bunched at the cone mouth and
// spreading out (compression -> rarefaction), thinning as they travel.
import { CX, CY, brush, swell, roundedPath, roundRect, arc, RAD, swingTransit } from "./lib.mjs";

function build({ push = 0, squeeze = 1, fire = 0, recoil = 0 } = {}) {
  const sx = 330 + push * 30 - recoil * 20; // virtual source (cone apex)
  const magnet = roundRect(sx - 110 - recoil * 10, CY - 72, sx - 14, CY + 72, 28);
  const coneDepth = 205 - push * 40;
  const coneH = 215;
  const cone = brush(
    roundedPath([[sx + coneDepth, CY - coneH], [sx, CY], [sx + coneDepth, CY + coneH]], 46),
    swell(64, 0, 0.5)
  );
  // radii of the fronts, measured from the apex: tight near the mouth, spreading
  const base = [255, 312, 384, 474, 590, 740];
  const widths = [58, 54, 48, 42, 36, 30];
  const waves = base.map((r0, k) => {
    const r = sx + (r0 - 255) * squeeze * (1 + fire * 0.25 * (k / 5)) + 255 + fire * 20 - sx;
    const phi = Math.min(46, Math.asin(Math.min(1, 250 / r)) / RAD);
    return brush(arc([sx, CY], r, -phi, phi, 160), swell(widths[k] * (1 - fire * 0.1), 0, 0.55));
  });
  const o = [sx, CY];
  // logo order [L0, R0, L1, R1, L2, R2, L3, R3]; spatial target L->R: magnet, cone, w0..w5
  return [
    { outline: cone, origin: o }, // L0 -> cone
    { outline: waves[5], origin: o }, // R0 -> outermost front
    { outline: magnet, origin: o }, // L1 -> magnet
    { outline: waves[4], origin: o }, // R1
    { outline: waves[0], origin: o }, // L2 -> first front (flips)
    { outline: waves[3], origin: o }, // R2
    { outline: waves[1], origin: o }, // L3 (flips)
    { outline: waves[2], origin: o }, // R3
  ];
}

export default {
  pieces: () => build(),
  poses: () => [
    { label: "rest", pieces: build() },
    { label: "anticipate", pieces: build({ push: -1, squeeze: 0.55 }) },
    { label: "kick", pieces: build({ push: 1, squeeze: 1.15, fire: 1 }) },
    { label: "rebound", pieces: build({ push: 0.2, squeeze: 0.9, recoil: 1 }) },
  ],
  transit: swingTransit({ spin: [0, 0, 0, 0, 180, 0, 180, 0], lift: [0, 0, 0, 0, -60, 0, 60, 0] }),
};
