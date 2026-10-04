import { CX, CY, brush, swell, arc, roundedPath, mirrorX } from "../morph-kit.mjs";

/**
 * Cassette: a bold brush shell holding two tape reels. Each reel is a nest of
 * three logo crescents wrapped round its hub, opening toward the middle, so
 * the waves logo sits inside the tape. The runtime behaviour gathers the
 * logo's arcs inside the shell, winds them into these reels and spins them.
 *
 * Each reel's spin circle (hub + outer crescent) clears the shell and the
 * other reel, so the crescents can turn freely at any angle.
 */
export default function cassette() {
  const halfW = 310;
  const top = 91; // shell spans the logo's own height
  const bottom = 472;
  const hubX = 146;
  const layers = [
    { r: 112, w: 44, span: 100 }, // L1 / R1 — outer wrap of tape
    { r: 73, w: 38, span: 106 }, // L2 / R2
    { r: 37, w: 29, span: 116 }, // L3 / R3 — innermost, round the hub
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
      58
    ),
    swell(44, 0, 0.45)
  );

  const hubL = [CX - hubX, CY];
  const hubR = [CX + hubX, CY];
  /** One tape crescent: convex side out (180° = left), tips reaching round the hub. */
  const crescent = (hub, { r, w, span }, dir) => brush(arc(hub, r, dir - span, dir + span), swell(w, 0, 0.55));

  const pieces = new Array(8);
  pieces[0] = { outline: shell, origin: [CX, CY] }; // L0
  pieces[1] = { outline: mirrorX(shell, CX), origin: [CX, CY] }; // R0
  // Logo ring n + 1 becomes reel layer n on its own side (the behaviour reads
  // the layer from the piece index); origin is the hub it spins on.
  layers.forEach((layer, n) => {
    pieces[n * 2 + 2] = { outline: crescent(hubL, layer, 180), origin: hubL }; // L1..L3
    pieces[n * 2 + 3] = { outline: crescent(hubR, layer, 0), origin: hubR }; // R1..R3
  });
  return pieces;
}
