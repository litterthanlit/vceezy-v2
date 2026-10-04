import spec from "./concept-g.mjs";
export default spec.poses().map((p) => ({ label: p.label, pieces: () => p.pieces }));
