export default ({ CY, swell }) => [
  { label: "A base", opts: {} },
  {
    label: "B fat",
    opts: {
      layers: [
        { r: 106, w: 40, span: 112 },
        { r: 68, w: 36, span: 118 },
        { r: 32, w: 30, span: 128 },
      ],
    },
  },
  {
    label: "C fat+trap",
    opts: {
      hubY: CY - 22,
      trap: { x0: 230, x1: 180, h: 62 },
      corner: 50,
      layers: [
        { r: 100, w: 40, span: 112 },
        { r: 64, w: 35, span: 118 },
        { r: 30, w: 29, span: 128 },
      ],
    },
  },
  {
    label: "D wider open",
    opts: {
      layers: [
        { r: 108, w: 44, span: 100 },
        { r: 70, w: 38, span: 106 },
        { r: 34, w: 30, span: 116 },
      ],
      power: 0.55,
    },
  },
];
