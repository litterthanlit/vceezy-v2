const WT = "/home/user/vceezy-v2/.claude/worktrees/agent-afc30dec9e671f452";
const { CX, CY, brush, arc } = await import(`${WT}/scripts/icons/morph-kit.mjs`);
const C = [CX, CY];
const plateau = (max, tau) => (s) => max * Math.min(1, s / tau, (1 - s) / tau) ** 0.55;
const halfRing = (r, side, over, width) => brush(arc(C, r, side - 90 - over, side + 90 + over, 180), width);
const halfDisc = (r, side) => arc(C, r, side - 96, side + 96, 120);

// static frame with waves mid-flight drawn as crescents, to judge the whole read
const make = (capR, sR, sW) => () => {
  const surround = (side) => halfRing(sR, side, 24, plateau(sW, 0.06));
  const flight = (side, r, w, span) => {
    const pts = brush(arc(C, r, side - span, side + span, 160), (s) => w * Math.sin(Math.PI * s) ** 0.5);
    return pts.map(([x, y]) => [CX + (x - CX) * 1.25, CY + (y - CY) * 0.92]);
  };
  return [
    { outline: flight(180, 330, 18, 55), origin: C },
    { outline: flight(0, 330, 18, 55), origin: C },
    { outline: flight(180, 235, 34, 70), origin: C },
    { outline: flight(0, 235, 34, 70), origin: C },
    { outline: surround(180), origin: C },
    { outline: surround(0), origin: C },
    { outline: halfDisc(capR, 180), origin: C },
    { outline: halfDisc(capR, 0), origin: C },
  ];
};
export const a_current_70_150_66 = make(70, 150, 66);
export const b_bigcone_64_158_50 = make(64, 158, 50);
export const c_bigcap_80_156_52 = make(80, 156, 52);
export const d_heavy_56_150_74 = make(56, 150, 74);
