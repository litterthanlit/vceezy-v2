import { make as makeOld } from "./concept-g-it3.mjs";
import { make } from "./concept-g.mjs";
export default [
  { label: "it3 sin^0.5", pieces: makeOld().pieces },
  { label: "beta 2.2", pieces: make({ bBeta: 2.2 }).pieces },
  { label: "beta 1.4", pieces: make({ bBeta: 1.4, wb: 42 }).pieces },
];
