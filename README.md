# VCEEZY logo morph: design exploration archive

This branch is an archive of the design exploration for the VCEEZY logo morph, done on 2026-10-03 and 2026-10-04. The logo loops through three shapes (waveform, bass, cassette) with transition effects between them. Most of the work went into finding a better **bass** shape.

The files come from a temporary scratch folder in a cloud session. That folder would have been deleted with the container, so the outputs are kept here. This branch has no shared history with the site code (it is an orphan branch). It is not meant to be merged.

The bass that shipped is round 2 concept `h1-flanked`, "Speaker flanked by the logo's waves". It was built into the site in PR #7 (branch `claude/vceezy-signal-icons`, commit `c818a09`).

## Timeline

| When (2026) | What | Where in this archive |
|---|---|---|
| Oct 3, 11:00–12:45 | First pass on the morph. Tuned the waveform, bass (ring and dot) and cassette shapes, then tried transition effects (goo, swirl, vortex, implode, hang, wobble, bloom) and hover states. Ended with the v2 loop video. | `explorations/{wf,cas,bass,harness}`, most of `recordings/`, `deliverables/vceezy-logo-morph*.{webm,mp4}` |
| Oct 3, 16:40–19:58 | **Round 1.** 8 new bass directions plus the current shape as a baseline. Three judges scored each one (instant read, brand and craft, motion and morph). The top 3 were refined, and a board was made. | `concepts/00-current … 08-knob`, `concepts/board`, `explorations/judge-brand`, `explorations/judge-motion/0*` |
| Oct 3, 20:15 – Oct 4, 00:49 | **Round 2.** 6 hybrids that combine the round 1 finalists. The same three judges scored them, and the round 1 finalists were scored again. The top 3 were refined, and a board was made. | `concepts/hybrids/h1 … h6`, `concepts/hybrids/board`, `concepts/judge-read`, `explorations/judge-bc`, `explorations/judge-motion/h*` |
| Oct 4, 08:54–11:40 | h1 built into the real component. It went through two review rounds (motion, interaction, code), one round of fixes, and a final check (tsc, eslint, build, exact-at-rest). | `recordings/bass`, `recordings/bass-r2`, `recordings/review-*`, `recordings/final-*` |
| Oct 4, 11:43 | Final videos exported | `deliverables/bass-speaker-*.mp4`, `deliverables/logo-morph-loop-v3.mp4` |

## Folder map

```
README.md
concepts/                 Round 1 and round 2 bass concepts, kept whole
  render-concept.mjs      Renderer that draws every concept sheet (see "Re-rendering")
  00-current/             Baseline: the bass shape before this exploration
  01-driver/ … 08-knob/   Round 1 directions
  board/                  Round 1 comparison board: board.png, board.html, assets/, gen.mjs
  judge-read/             Round 2 read judge's 90px lineup (lineup.png, a.png, b.png)
  hybrids/
    h1-flanked/ … h6-plate-unboxed/   Round 2 hybrids
    board/                Round 2 comparison board: board.png, board.html, assets/, gen.mjs
explorations/
  bass/                   First-pass bass shape variants and crops (ring-and-dot era)
  cas/                    Cassette shape studies: shell/trapezoid A/B, bloom, v1–v3 at 640px and 90px
  wf/                     Waveform bar profiles, meter simulation, step/hover renderers
  harness/                Scripts that render the real <VceezyLogo/>: scrub.mjs (fake clock),
                          preview.mjs, verify-rest.mjs (exact-at-rest check), compare/highlights/variants/perf
  judge-motion/           Motion judge's dense transit/beat/kick strips and jump-probe scripts (both rounds)
  judge-brand/            Round 1 brand judge's crops and rows
  judge-bc/               Round 2 brand & craft judge's zooms
recordings/               Selected outputs from recordings of the real component (see below)
deliverables/             Exported videos and specimen/frame PNGs
journals/                 Raw workflow journals (JSONL) with every concept's full rationale,
                          variants, self-critique, judge critiques and scores, plus the final build reviews
  round1-concepts.jsonl
  round2-hybrids.jsonl
  final-bass-build.jsonl
```

### Inside a concept folder

- `concept.mjs`: the module submitted to the round. Finalists also have `refined.mjs`.
- Other `*.mjs` files: variants, iterations and helpers (`lib.mjs`, `core.mjs` and similar).
- Render output folders: `final/` is the sheet shown to the judges, and `refined/` is the refined finalist. The rest (`out-*`, `it*`, `r*`, `qa*`, `variants/…`) are iterations. Each one holds:
  - `sheet.png`: everything below on one page
  - `still.png`: the held shape at 640px
  - `still-90.png`: navbar size, beside the 90px logo
  - `transit.png`: logo → shape in 7 frames
  - `poses.png`: hold keyframes
  - `dark.png`: terminal palette
  - `frames.json`: the aligned 8-piece / 128-point data
  - the `*.html` page each PNG was rendered from
- Loose PNGs in a concept folder are comparison strips and zooms (`cmp-*`, `zoom-*`, `strip-*`, `fr-*`, `beat-*`).

There are 187 render folders with a `sheet.png` across the 15 concept folders.

### recordings/

Each folder is one recording of the real `<VceezyLogo/>`, made with `explorations/harness/scrub.mjs` or `preview.mjs`. Only these outputs are kept: `sheet.png`, `transitions.png`, `key-moments.png`, `verify.txt`, `report.txt` and `video.mp4`/`video.webm`. The PNG comparison boards that sat loose in the runs folder (`fx-*.png`, `iso.png`, `combo.png`, `c1.png`, `hv*.png` and others) are also kept. Final runs keep all of their PNGs.

| Prefix | Content |
|---|---|
| `baseline` | The morph before any of this work |
| `waveform-*`, `wf-step-*`, `wf-hover-*` | Waveform iterations. `waveform-final*` is the final version (light, dark, 90px). |
| `cassette-*`, `cas-det-*` | Cassette iterations. `cassette-final*` and `cassette-final-det*` are the final versions. |
| `bass-1` … `bass-16`, `bass-final*`, `bass-hover`, `bass-taper` | First-pass (ring-and-dot) bass iterations |
| `fx-*`, `iso-*`, `combo-*`, `c1-*`, `c2-*` | Transition effect trials: goo, swirl, vortex, implode, hang, wobble, bloom, and combinations. `fx-goo-*` and `fx-gooout-*` compare goo strengths against the shipped setting. `fx-final-*`, `fx-new-*` and `fx-verify*` are late full-loop checks. |
| `hv-*`, `hv2-*` | Hover states: entry, wind, play, stop, re-enter, bloom |
| `final-640`, `final-sheet` | v2 loop final (Oct 3) |
| `bass/`, `bass-r2/` | h1 speaker bass build. `bass-r2/final/best-sheet.png` and `bass-r2/final/video.mp4` are the build's best outputs. |
| `review-r1-*`, `review-r2-*` | Reviewer runs for the h1 build (motion, interaction, code) |
| `final-bass-*`, `final-loop-640`, `final-sheet-*`, `final-verify-*`, `final-check` | Final verification of the shipped bass and the full loop (Oct 4) |

### deliverables/

- Videos:
  - `vceezy-logo-morph.webm`: first version
  - `vceezy-logo-morph-v2.mp4`: v2 loop
  - `logo-morph-loop-v3.mp4`: shipped loop, waveform → speaker bass → cassette
  - `bass-speaker-640.mp4`, `bass-speaker-dark.mp4`, `bass-speaker-navbar-90px.mp4`: the shipped bass
- PNGs:
  - frame sheets: `vceezy-logo-morph-frames.png`, `vceezy-logo-morph-v2-frames.png`
  - specimens: `vceezy-icons-specimen.png`, `specimen.png`, `vceezy-signal-field.png`
  - other: small navbar/player checks, plus the HTML pages some of them were rendered from
- `frames/`: the 50-frame dump of the first version

## Concepts

The mean is the average of the three judge scores (each out of 10): instant read / brand & craft / motion & morph. Scores come from the judges in each round's journal.

| Round | ID | Title | One-line description | Mean (read / craft / motion) | Outcome |
|---|---|---|---|---|---|
| 1 | `00-current` | Current ring-and-dot bass (baseline) | The bass shape in the site before this exploration: a ring around a dot. It still reads as a bullseye. | 2.7 (2 / 2.5 / 3.5) | Baseline |
| 1 | `01-driver` | Driver, evolved | A subwoofer front plate: a machined rounded-square frame with four corner screws around a lit speaker cone. | 6.5 (8 / 5 / 6.5) | Finalist, refined. Re-scored 5.8 in round 2. |
| 1 | `02-perspective` | Subwoofer in 3/4 perspective | A subwoofer turned three-quarters, cone sunk to an off-centre dust cap with the magnet behind, firing two waves of air. On the beat the cone punches out. | 6.7 (6 / 7 / 7) | Finalist, refined, top of round 1. Re-scored 6.5 in round 2. |
| 1 | `03-clef` | Brush bass clef | The logo's crescents swirl into a bold brush-stroke bass clef. On every kick it breaks open into crescents and snaps back. | 6.2 (9 / 6.5 / 3) | Finalist, refined. Re-scored 6.3 in round 2. |
| 1 | `04-strings` | Ringing E: vibrating bass strings | Four bass strings, thickest at the bottom. The low E has just been plucked and rings as a blur of nested arcs. | 4.5 (3 / 3.5 / 7) | No |
| 1 | `05-808` | 808 sub-wave | The logo's crescents turn on their side and become one huge, slow sine wave that pumps, flips and stretches like an 808 kick. | 5.5 (3 / 6 / 7.5) | No (its wave was reused in h5) |
| 1 | `06-air` | Air push | A woofer seen from the side, a big magnet behind a heavy cone, pushing a wall of thick sound waves that spread as they travel. | 6.0 (7 / 4.5 / 6.5) | No |
| 1 | `07-kick` | Kick drum | The logo folds into a kick drum seen at an angle, with a felt beater, spurs and two boom waves. On hold the beater slams the drum. | 5.0 (5 / 4 / 6) | No |
| 1 | `08-knob` | Bass boost knob | A solid bass knob cranked past max. The crescent meter around it swells and spills over into the logo's own ))) waves. | 4.3 (4 / 4.5 / 4.5) | No |
| 2 | `h1-flanked` | Speaker flanked by the logo's waves | ((◉)): a front-on round woofer (basket with 4 screw lugs, lit roll, dust cap) flanked by two logo crescents per side, which fire outward as shockwaves on every kick. Built from 02 + 01, with 03's brush finish. | 6.8 (6.5 / 6.5 / 7.5) | Finalist, refined. **Chosen and shipped in PR #7 as the bass.** |
| 2 | `h2-perspective-plate` | 3/4 subwoofer with a machined frame | A squircle subwoofer plate turned 44°: its side wall is a logo crescent parted from a machined rim by a hairline. It has four corner screws, a recessed cone with a dust cap, and two pressure fronts. Built from 02 + 01. | 5.8 (7.5 / 4.5 / 5.5) | No |
| 2 | `h3-clef-speaker` | Clef that is a speaker | A brush bass clef whose ball is a speaker (surround ring with a sunk dust cap) and whose colon fuses into one ")" shockwave on every kick. Built from 03 + 01 + 02. | 6.7 (7.5 / 6 / 6.5) | Finalist, refined |
| 2 | `h4-clef-of-crescents` | Clef built from the logo's crescents | A brush bass clef made of logo pieces: a teardrop head, a big logo crescent for the curl, a thinner nested crescent, and two dots. On the kick the curl swings like a cone and the logo's ")))" bursts out. Built from 03 + 02. | 7.5 (8.5 / 7 / 7) | Finalist, refined. Highest mean in round 2. |
| 2 | `h5-sub-808` | Subwoofer firing an 808 wave | The 3/4 brush subwoofer fires one giant pure-sine 808 wave: a single tapered stroke that swells outward and stretches as the pitch glides down. Built from 02 + 05. | 5.3 (5.5 / 4 / 6.5) | No |
| 2 | `h6-plate-unboxed` | Front plate, unboxed | A round driver whose basket is four tapered logo crescents bolted with four diagonal screws, around a brush ensō surround and a solid dust cap. There is no box. Built from 01 + 02. | 4.5 (4 / 4.5 / 5) | No |

Finalists and the shipped bass:
- **Round 1 finalists (refined):** `02-perspective`, `01-driver` and `03-clef`. Each has a `refined.mjs` and a `refined/` render folder.
- **Round 2 finalists (refined):** `h4-clef-of-crescents`, `h1-flanked` and `h3-clef-speaker`. Each has a `refined.mjs` and a `refined/` render folder.
- **Shipped:** `h1-flanked` was the one built. Its folder also holds the later iterations (`it1`–`it10`, `r1-A/B/C`, `r2`, `lugs`, `pz`, `sv`). The production port lives in the site repo, not in this archive: `scripts/icons/morphs/bass.mjs`, `src/components/icons/morphs/bass.ts` and the regenerated `src/components/icons/logo-morph-data.ts`. Its review and verification outputs are under `recordings/bass-r2`, `recordings/review-r2-*` and `recordings/final-*`.

The judges' full critiques, the variants each concept tried and the reasons are in `journals/`. Each `"type":"result"` line holds one concept or one judge.

## Re-rendering a concept

```
node concepts/render-concept.mjs <concept module .mjs> <outDir> [--title "Name"]
# e.g.
node concepts/render-concept.mjs concepts/hybrids/h1-flanked/refined.mjs /tmp/h1-refined
```

This writes `still.png`, `still-90.png`, `transit.png`, `poses.png` (if the module has poses), `dark.png`, `sheet.png` and `frames.json` to `outDir`.

Requirements:
- `render-concept.mjs` imports the site's morph kit by absolute path: `/home/user/vceezy-v2/scripts/icons/morph-kit.mjs`. You need the vceezy-v2 repo checked out at `/home/user/vceezy-v2` on a branch that has that file (it was added in commit `9fa613a` on `claude/vceezy-signal-icons`, PR #7). Otherwise, edit the `KIT` constant at the top of the script.
- It screenshots with headless Chromium at `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`. Edit the `CHROME` constant to point at a local Chrome or Chromium.
- Some helper scripts (both `board/gen.mjs` files, `judge-read/lineup.mjs`, `03-clef/r/logotip.mjs`, a few in `h1-flanked/r2`, `h4-clef-of-crescents/wr` and `explorations/`) still contain the original scratch folder path `/tmp/claude-0/-home-user-vceezy-v2/081ca60d-dfbe-5971-8527-b3677caf303c/scratchpad/`. To run them, replace that prefix with the path of this checkout. In this archive, `runs/` became `recordings/`, and `bass/`, `cas/`, `wf/`, `harness/` and `judge-*/` moved under `explorations/`.
- The scripts in `explorations/harness` render the real component. They take `--root <vceezy-v2 checkout>` and need its `node_modules`, Playwright and esbuild.

## Not included

- Recording bulk:
  - per-frame dumps (`frames/`)
  - per-run site bundles (`site/`) and `entry.tsx`
  - full copies of the site repo made by the reviewers (`review-r2-code/repo`, `review-r2-interaction/gen`, `review-r2-motion/genroot`)
  - raw `frames.json` and `sheet.html` in recordings (up to 17 MB each; `sheet.png` is kept)
  - QA scenario JSON dumps
  - other PNG crops in non-final runs
  - per-run scripts and logs
- The scratch folder's `tools/` (esbuild `node_modules`) and `base-root/` (a copy of the site source with `node_modules`).
- `video/`, which duplicates `deliverables/vceezy-logo-morph.webm`.
- Loose scratch scripts and logs (`*.py`, `*.cjs`, `*.mjs`, `*.log`), `frames-before.json` and two Navbar `.tsx` snippets.
