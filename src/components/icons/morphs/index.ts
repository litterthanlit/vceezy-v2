import type { MorphName } from "../logo-morph-data";
import type { MorphBehavior } from "./types";
import { waveform } from "./waveform";
import { bass } from "./bass";
import { cassette } from "./cassette";

/** Runtime behaviour per morph target. Shapes live in scripts/icons/morphs/. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const behaviors: Record<MorphName, MorphBehavior<any>> = { waveform, bass, cassette };
