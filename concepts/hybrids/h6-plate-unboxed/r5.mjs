import spec from "./concept-g.mjs";
export default [{ label: "it5 rest", pieces: spec.pieces }, ...spec.poses().map((p) => ({ label: p.label, pieces: () => p.pieces }))];
