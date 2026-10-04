export default ({ CY }) => [
  { label: "v3 default", opts: {} },
  { label: "v3 trap shallow", opts: { trap: { x0: 236, x1: 196, h: 44, r0: 14, r1: 16 } } },
  {
    label: "v3 big reels",
    opts: {
      hubX: 146,
      layers: [
        { r: 112, w: 44, span: 100 },
        { r: 73, w: 38, span: 106 },
        { r: 37, w: 29, span: 116 },
      ],
    },
  },
];
