import type { MorphName } from "../logo-morph-data";
import type { MorphBehavior } from "./types";
import { waveform } from "./waveform";
import { bass } from "./bass";
import { sub808 } from "./sub808";
import { cassette } from "./cassette";
import { subwoofer } from "./subwoofer";
import { feedback } from "./feedback";
import { fork } from "./fork";
import { headphones } from "./headphones";
import { disc } from "./disc";
import { speaker } from "./speaker";
import { kick } from "./kick";
import { sidechain } from "./sidechain";
import { detune } from "./detune";
import { hall } from "./hall";
import { scratch } from "./scratch";
import { reverse } from "./reverse";

/** Runtime behaviour per morph target. Shapes live in scripts/icons/morphs/. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const behaviors: Record<MorphName, MorphBehavior<any>> = { waveform, bass, 808: sub808, cassette, subwoofer, feedback, fork, headphones, disc, speaker, kick, sidechain, detune, hall, scratch, reverse };
