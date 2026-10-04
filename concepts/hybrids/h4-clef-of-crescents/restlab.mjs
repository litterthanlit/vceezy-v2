import { clef } from "./concept.mjs";
export default {
  pieces: () => clef.build({}),
  poses: () => [
    { label: "rest: hidden nest (current)", pieces: clef.build({}) },
    { label: "rest: one echo shown", pieces: clef.build({ nest: { echo1: 1 }, echoW: { echo1: -0.35 } }) },
    { label: "rest: one echo, thin", pieces: clef.build({ nest: { echo1: 1 }, echoW: { echo1: -0.5 } }) },
    { label: "rest: both shown", pieces: clef.build({ nestAll: 1, echoW: { echo1: -0.35, echo2: -0.35 } }) },
  ],
};
