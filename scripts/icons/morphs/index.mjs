/**
 * Registry of logo morph targets. Each module default-exports a function
 * returning 8 pieces: { outline: [x, y][], origin: [x, y], meta?: {...},
 * alignBy?: (pts) => [x, y][], sampled?: true } (see ../logo-morph.mjs for
 * alignBy and sampled).
 * The runtime behaviour for each lives in src/components/icons/morphs/.
 */
import waveform from "./waveform.mjs";
import bass from "./bass.mjs";
import sub808 from "./sub808.mjs";
import cassette from "./cassette.mjs";
import subwoofer from "./subwoofer.mjs";
import feedback from "./feedback.mjs";
import fork from "./fork.mjs";
import headphones from "./headphones.mjs";
import disc from "./disc.mjs";
import speaker from "./speaker.mjs";
import kick from "./kick.mjs";
import sidechain from "./sidechain.mjs";
import detune from "./detune.mjs";
import hall from "./hall.mjs";
import scratch from "./scratch.mjs";
import reverse from "./reverse.mjs";

export const morphs = { waveform, bass, 808: sub808, cassette, subwoofer, feedback, fork, headphones, disc, speaker, kick, sidechain, detune, hall, scratch, reverse };
