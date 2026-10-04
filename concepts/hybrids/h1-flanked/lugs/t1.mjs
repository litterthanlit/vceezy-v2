import { make, LOOK, makeTransit, TIMING } from "../c4.mjs";
const m = make(LOOK);
export default { ...m, transit: makeTransit({ ...TIMING, waves: [0.0, 0.66], frame: [0.0, 0.5] }) };
