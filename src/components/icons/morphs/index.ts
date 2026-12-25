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
import { turntable } from "./turntable";
import { woofer } from "./woofer";
import { tape } from "./tape";
import { knob } from "./knob";
import { scratch } from "./scratch";
import { play } from "./play";
import { loop } from "./loop";
import { drum, faders, keys, mic, note, pads } from "./cradled-gear";

/** Runtime behaviour per morph target. Shapes live in scripts/icons/morphs/. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const behaviors: Record<MorphName, MorphBehavior<any>> = {
  waveform,
  bass,
  808: sub808,
  cassette,
  subwoofer,
  feedback,
  fork,
  headphones,
  disc,
  speaker,
  turntable,
  woofer,
  tape,
  knob,
  scratch,
  play,
  loop,
  pads,
  keys,
  faders,
  drum,
  mic,
  note,
};
