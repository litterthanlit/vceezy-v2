import sys
TPL='''import { make, hold } from "./core.mjs";
const M = make(%s);
const build = hold(M);
export const POSES = %s;
export default { pieces: () => build(), poses: () => Object.entries(POSES).map(([label, q]) => ({ label, pieces: build(q) })) };
'''
POSES='''{
  rest: {},
  inhale: { sy: 1.04, tilt: -3, lift: -4, cone: -1, fire: -0.45, tail: -0.7 },
  kick: { sy: 0.84, tilt: 3, lift: 14, cone: 1, fire: 1, tail: 1 },
  snap: { sy: 1.03, tilt: -1.5, lift: -4, cone: -0.4, fire: -0.3, tail: -0.6 },
}'''
def gen(name, params, poses=POSES):
    open(name+'.mjs','w').write(TPL%(params,poses))
