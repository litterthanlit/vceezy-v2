# VCEEZY Dark Mode Terminal — Design Spec

## Concept

The dark mode homepage becomes an interactive terminal interface. Users navigate a file-system-like interface using `npm run <script>` commands. A cinematic boot sequence plays on entry, frequency bars pulse along the bottom edge, and each section morphs in when its command is executed. The terminal is named **Vercury** (the VCEEZY universe's planet).

---

## Boot Sequence (4-6 seconds)

Cinematic terminal boot plays on every dark mode homepage visit. Lines appear one at a time with staggered timing:

```
[0.0s]  vceezy v2.0.0
[0.4s]  connecting to hedera_mainnet...
[1.0s]  ████████████████████████ 100%
[1.4s]  signal locked // frequency: 85FF89
[2.0s]  decrypting vercury... ▓▒░█▓▒░█▓▒ (scrambled chars that resolve to "ready")
[2.8s]  vercury loaded. 8 transmissions found.
[3.5s]
[3.5s]  vceezy@vercury:~$ npm run
[4.0s]  Scripts available:
          transmissions    View the transmission log
          crew             Load crew manifest
          operator         Access operator file
          lost-tapes       Enter Lost Tapes
          collaborators    Signal partners
[5.0s]  vceezy@vercury:~$ _  (blinking cursor, ready for input)
```

Implementation: phased state machine component (`TerminalBoot`). Each line is a phase with a delay. The "decrypting" line uses the existing `GlitchText` scramble-to-reveal pattern. The progress bar fills character by character.

---

## Terminal Interface

### Fixed Prompt Bar
- Fixed below the navbar, always visible while scrolling
- Shows `vceezy@vercury:~$` with a real `<input>` and blinking cursor
- Green text on dark background, monospace (JetBrains Mono)
- z-index below navbar but above page content

### Command Pills
- Displayed below the prompt when the directory listing is active
- Styled as clickable buttons: `npm run transmissions`, `npm run crew`, etc.
- Sharp corners, border in accent green, monospace text
- On click: typewriter animation types the command into the input field, then executes after a brief pause

### Real Keyboard Input
- The input field accepts typed commands
- Typing `npm run cr` highlights `crew` in the suggestion pills (autocomplete)
- Enter key executes the command
- `npm run` (no argument) returns to the directory listing
- Unknown commands display: `error: script "xyz" not found. run "npm run" for available scripts.`

### Terminal Output Area
- Below the prompt bar, scrollable
- Boot sequence output renders here first
- Directory listing renders here after boot
- When a command executes, the output area transitions to the selected section content

---

## Section Commands & Content

Each command loads its corresponding section. All existing dark mode section content is preserved exactly as built.

| Command | Section Name | Content |
|---------|-------------|---------|
| `npm run transmissions` | Transmission Log | All 5 TransmissionSection components (genesis, expansion, liftoff, standard, lost-tapes) with StatChips, NoiseSeparators between them |
| `npm run crew` | Crew Manifest | 6 CrewCard dossier components in a 2-column grid |
| `npm run operator` | Operator File | Vcente! profile — bordered data table (Status, Credits, Founded, Standard, Mission) + bio paragraph |
| `npm run lost-tapes` | Lost Tapes | StemFlow component + stat chips (∞ evolving, 5 stem layers) + description |
| `npm run collaborators` | Signal Partners | 5 collaborators listed with name + role |

### Footer CTA
The "ENTER THE UNIVERSE" footer CTA with "TAP IN →" button is always visible below the active section content, regardless of which command is active.

---

## Section Morph Animation

When a command executes:

1. **Typewriter** — command text types into the input (40ms per character)
2. **Execute** — terminal prints `> Loading crew manifest...` below the prompt
3. **Fade out** — current content fades out (opacity 1→0, 150ms)
4. **Fade in** — new section fades up using the standard animation: `initial: { opacity: 0, y: 20, filter: "blur(4px)" }`, `animate: { opacity: 1, y: 0, filter: "blur(0px)" }`, `transition: { type: "spring", stiffness: 100, damping: 30 }`

Going back: typing `npm run` (no args) fades current section out and shows the directory listing.

---

## Sound Visualizer — Frequency Bars

### Position & Layout
- Fixed to the bottom edge of the viewport
- Full viewport width, ~60px tall
- Behind all content (negative z-index)
- Pointer-events: none

### Appearance
- 40-50 thin vertical bars evenly spaced across the width
- Color: `#85FF89` at 15-20% opacity
- Each bar has a different max height (randomized, 20-60px range)

### Animation
- CSS `@keyframes` using `transform: scaleY()` (compositor-only property)
- Each bar has a different `animation-duration` (0.8s-2.5s range) and `animation-delay` for organic feel
- Slow, ambient pulsing — not frantic, feels like a system heartbeat
- `animation-timing-function: ease-in-out` with `infinite` and `alternate` direction

### Reduced Motion
- `prefers-reduced-motion: reduce` — animation disabled, bars shown at static heights

### Component
- Standalone `FrequencyBars` component
- Rendered inside `DarkHomePage` only
- Pure CSS animation, no JavaScript animation frames

---

## Architecture

### New Components

1. **`src/components/terminal/DarkTerminal.tsx`** (client component)
   - Main orchestrator for the terminal experience
   - Manages state: `phase` (boot | ready), `activeSection` (null | string)
   - Renders: TerminalBoot → TerminalPrompt + content area
   - Wraps existing section components

2. **`src/components/terminal/TerminalBoot.tsx`** (client component)
   - Boot sequence animation
   - Phased state machine: renders lines one at a time with delays
   - Calls `onComplete` when boot finishes
   - Uses existing GlitchText pattern for the "decrypting" line

3. **`src/components/terminal/TerminalPrompt.tsx`** (client component)
   - Fixed prompt bar with input field
   - Command parsing and autocomplete
   - Typewriter animation on command execution
   - Renders command pills when directory listing is active

4. **`src/components/terminal/FrequencyBars.tsx`** (client component)
   - Fixed bottom frequency visualizer
   - CSS-only animation with `scaleY` transforms
   - Respects `prefers-reduced-motion`

### Modified Files

- **`src/app/(app)/page.tsx`** — `DarkHomePage` function refactored to use `DarkTerminal` as the wrapper. Existing section JSX extracted into named section components or kept inline but conditionally rendered based on `activeSection`.

### Unchanged
- All existing section components (TransmissionSection, CrewCard, StatChip, StemFlow, NoiseSeparator, DataGutter)
- All other pages (Collection, Player, NFT detail)
- Navbar, Footer
- Light mode homepage
- globals.css (CRT background, ambient glow, design tokens)
- Theme toggle system

---

## Command Registry

```typescript
const COMMANDS = [
  { script: "transmissions", label: "View the transmission log" },
  { script: "crew", label: "Load crew manifest" },
  { script: "operator", label: "Access operator file" },
  { script: "lost-tapes", label: "Enter Lost Tapes" },
  { script: "collaborators", label: "Signal partners" },
] as const;
```

---

## Interaction Details

- **Focus**: Terminal input auto-focuses after boot sequence completes
- **Mobile**: Command pills are the primary interaction; keyboard input works but pills are more prominent
- **Escape key**: Returns to directory listing (same as `npm run`)
- **Tab key**: Cycles through autocomplete suggestions
- **Browser back/forward**: Not affected — this is all client-side state within the single page

---

## Constraints

- All animations use spring physics (stiffness: 100, damping: 30) per CLAUDE.md standard, except:
  - Typewriter effect uses fixed intervals (40ms per char)
  - Boot sequence uses fixed delays
  - Frequency bars use CSS keyframes (continuous ambient animation)
- No clipPath or scale entry animations
- `prefers-reduced-motion` respected on all animations
- Terminal fonts: JetBrains Mono (body), VT323 (headings), Press Start 2P (display) — existing dark mode font stack
