import { CX, CY, brush, swell, arc, roundedPath, mirrorX } from "../morph-kit.mjs";

/**
 * Cassette: a roomy brush shell with two small tape reels riding high and the
 * head bridge — the trapezoid where the tape runs past the heads — standing
 * on the bottom edge. Each reel is a nest of two logo crescents wrapped round
 * its hub, opening toward the middle, so the waves logo sits inside the tape.
 * The runtime behaviour gathers the logo's arcs inside the shell, winds them
 * into these reels and spins them.
 *
 * Each reel's spin circle (hub + outer crescent) clears the shell, the bridge
 * and the other reel, so the crescents can turn freely at any angle.
 */
export default function cassette() {
  const halfW = 300;
  const top = 86;
  const bottom = 478;
  const hubX = 166;
  const hubY = 258; // the reels ride a touch above centre, leaving room for the bridge
  const layers = [
    { r: 70, w: 34, span: 104 }, // L2 / R2 — outer wrap of tape
    { r: 33, w: 25, span: 116 }, // L3 / R3 — round the hub
  ];

  /** Left half of the shell, top-centre round to bottom-centre, tapering to points. */
  const shell = brush(
    roundedPath(
      [
        [CX, top],
        [CX - halfW, top],
        [CX - halfW, bottom],
        [CX, bottom],
      ],
      54
    ),
    swell(40, 0, 0.45)
  );

  /**
   * Left half of the head bridge: its top edge from the centre, then the
   * slanted side down onto the shell's bottom edge. The halves overlap at full
   * weight in the middle, so the top edge reads as one stroke.
   */
  const bridgeTop = 392;
  const bridge = brush(
    roundedPath(
      [
        [CX + 8, bridgeTop], // a little past the centre, under the other half
        [CX - 178, bridgeTop],
        [CX - 214, bottom - 6],
      ],
      18
    ),
    // full weight where the halves meet at the centre (one unbroken edge), tapering to a needle at the foot
    (t) => 28 * Math.sin((Math.PI / 2) * Math.min(1, (1 - t) / 0.35)) ** 0.5
  );

  const hubL = [CX - hubX, hubY];
  const hubR = [CX + hubX, hubY];
  /** One tape crescent: convex side out (180° = left), tips reaching round the hub. */
  const crescent = (hub, { r, w, span }, dir) => brush(arc(hub, r, dir - span, dir + span), swell(w, 0, 0.55));

  const pieces = new Array(8);
  pieces[0] = { outline: shell, origin: [CX, CY] }; // L0
  pieces[1] = { outline: mirrorX(shell, CX), origin: [CX, CY] }; // R0
  pieces[2] = { outline: bridge, origin: [CX, CY] }; // L1
  pieces[3] = { outline: mirrorX(bridge, CX), origin: [CX, CY] }; // R1
  // Logo ring n + 2 becomes reel layer n on its own side (the behaviour reads
  // the layer from the piece index); origin is the hub it spins on.
  layers.forEach((layer, n) => {
    pieces[n * 2 + 4] = { outline: crescent(hubL, layer, 180), origin: hubL }; // L2, L3
    pieces[n * 2 + 5] = { outline: crescent(hubR, layer, 0), origin: hubR }; // R2, R3
  });
  return pieces;
}
