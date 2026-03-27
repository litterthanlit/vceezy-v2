# Merch Store + MIDI Keyboard — Design Spec

## Overview

Three features added to the Vercury terminal:
1. `npm run merch` — password-gated command that navigates to a merch store page
2. `/merch` page — dark-mode-only terminal-styled product catalog with placeholder products
3. `npm run midi` — interactive single-octave MIDI keyboard playable with mouse/keyboard

---

## 1. `npm run merch` — Password Gate

### Flow

```
vceezy@vercury:~$ npm run merch
> Restricted area. Enter access code:
> ********
> Access granted. Loading merch store...
[navigates to /merch]
```

### Requirements

- Added to `COMMANDS` array in TerminalPrompt with `{ script: "merch", label: "Restricted area", loading: "..." }`
- The `merch` command does NOT behave like other commands (which load inline sections). Instead it triggers a password prompt flow.
- DarkTerminal intercepts `merch` in `handleExecute` — instead of loading a section, it sets state to `passwordMode: true`
- Password prompt renders inline in the terminal content area:
  - Line: `> Restricted area. Enter access code:`
  - Input field (masked with `*` characters, same monospace styling as the main prompt)
  - Enter submits
- Correct password: `unemployment`
  - Shows `> Access granted. Loading merch store...` in accent green
  - After 800ms delay, navigates to `/merch` via `router.push("/merch")`
- Wrong password:
  - Shows `access denied. invalid credentials.` in `text-error`
  - Input clears, cursor reappears for retry
  - No lockout, unlimited retries
- Password check is client-side only (fun gate, not security)
- The merch pill in the directory listing is styled with `border-error/40` instead of `border-border` to signal it's restricted
- Escape key cancels password mode and returns to directory listing

### Technical

- State addition in DarkTerminal: `passwordMode: boolean`
- New inline component or JSX block for the password prompt (not a separate file — it's small)
- Uses `useRouter` from `next/navigation` for navigation
- Import `useRouter` in DarkTerminal

---

## 2. `/merch` — Merch Store Page

### Route

- `src/app/(app)/merch/page.tsx` — dark-mode-only page
- If visited directly (without going through the terminal password), show an access code prompt before revealing the store
- Store the "authenticated" state in `sessionStorage` key `vceezy-merch-access`

### Access Gate

When the page loads:
1. Check `sessionStorage.getItem("vceezy-merch-access")`
2. If not set, show a terminal-styled password prompt (same design as the terminal one)
3. On correct password, set `sessionStorage.setItem("vceezy-merch-access", "true")` and reveal the store
4. The terminal `npm run merch` command also sets this sessionStorage value before navigating

### Page Layout

- Dark background, same CRT dot-matrix + ambient glow (inherited from globals.css body styles)
- Header: `VCEEZY MERCH // RESTRICTED ACCESS` in font-display, accent green, tracked
- Back link: `← back to vercury` linking to `/`
- Product grid: `grid-cols-1 sm:grid-cols-2` with `gap-4`

### Product Card Design

Each product is a terminal-styled card:
- Sharp corners (rounded-none), border in accent green (`border-border`)
- Accent green top border (`border-t-accent/30`) like CrewCard dossier style
- Product image area: aspect-square with dark bg, image inside
- Product name: `text-accent font-mono text-sm uppercase tracking-[2px]`
- Price: `text-text-secondary font-mono text-sm`
- Size selector: row of terminal buttons (S, M, L, XL) — `border-border` default, `border-accent text-accent` when selected
- "NOTIFY ME" button: `border-accent/40 text-accent` terminal button style
  - On click: button text changes to `> notification registered.` for 2 seconds, then resets
- Optional "COMING SOON" label: replaces the notify button, displayed in `text-text-muted`

### Placeholder Products

Hardcoded array, no API:

```typescript
const MERCH_ITEMS = [
  { name: "VCEEZY TEE", price: "$45", image: null, sizes: ["S", "M", "L", "XL"], available: true },
  { name: "VCEEZY HOODIE", price: "$85", image: null, sizes: ["S", "M", "L", "XL"], available: true },
  { name: "VERCURY POSTER", price: "$25", image: null, sizes: null, available: true },
  { name: "LOST TAPES VINYL", price: "$35", image: null, sizes: null, available: false },
  { name: "VCEEZY CAP", price: "$30", image: null, sizes: ["ONE SIZE"], available: true },
  { name: "FREQUENCY STICKER PACK", price: "$12", image: null, sizes: null, available: true },
];
```

Images are `null` for now — show a placeholder div with the product name in small muted text.

### Component Structure

- `src/app/(app)/merch/page.tsx` — page component (client component)
- `src/components/merch/MerchCard.tsx` — individual product card
- `src/components/merch/MerchGate.tsx` — password prompt gate (reusable between terminal and direct access)

---

## 3. `npm run midi` — Interactive MIDI Keyboard

### Command

Added to `COMMANDS` array: `{ script: "midi", label: "Play MIDI keyboard", loading: "Initializing synthesizer..." }`

Renders inline in the terminal content area like other sections (transmissions, crew, etc.).

### Keyboard Layout

- 13 keys: C4, C#4, D4, D#4, E4, F4, F#4, G4, G#4, A4, A#4, B4, C5
- 8 white keys + 5 black keys in standard piano layout
- Total width: `max-w-lg` (fits within the terminal content width)
- White keys: ~50px wide, ~160px tall, `bg-surface` (`#111116`), `border border-border`
- Black keys: ~30px wide, ~100px tall, `bg-accent` (`#85FF89`), positioned overlapping between white keys
- Sharp corners on all keys (rounded-none)
- Small text label on each key showing the keyboard shortcut (A, S, D, etc.)

### Visual Feedback

- White key pressed: `bg-accent` (flashes green)
- Black key pressed: `bg-surface` (flashes dark — inverts)
- Transition: instant on press, 150ms fade back on release
- No scale animations

### Keyboard Mapping

```
White keys: A(C4) S(D4) D(E4) F(F4) G(G4) H(A4) J(B4) K(C5)
Black keys: W(C#4) E(D#4) T(F#4) Y(G#4) U(A#4)
```

### Sound — Web Audio API

- Create `AudioContext` on first interaction (browser autoplay policy)
- Each key triggers an `OscillatorNode` with the correct frequency:
  - C4=261.63, C#4=277.18, D4=293.66, D#4=311.13, E4=329.63
  - F4=349.23, F#4=369.99, G4=392.00, G#4=415.30, A4=440.00
  - A#4=466.16, B4=493.88, C5=523.25
- Waveform: square wave (fits terminal aesthetic — harsh, digital)
- Envelope: instant attack, 150ms release (gain ramps to 0)
- Gain: 0.15 (not too loud)
- Polyphonic: multiple keys can play simultaneously

### Branding

- Above the keyboard: `VCEEZY MIDI` in font-display, small, accent green
- Below the keyboard: `use keyboard keys A-K to play` in text-muted, small

### Component

- `src/components/terminal/MidiKeyboard.tsx` — standalone client component
- Manages own AudioContext, key state, event listeners
- Keyboard event listeners added/removed on mount/unmount
- Rendered in DarkTerminal's AnimatePresence with standard section animation
- Back button `← npm run` above the keyboard

---

## Constraints

- All animations follow CLAUDE.md standard: spring(100, 30), fadeUp + blur
- Terminal fonts throughout: JetBrains Mono body, VT323 headings, Press Start 2P display
- No light mode for merch page — dark only
- `prefers-reduced-motion`: keyboard visual feedback uses opacity only (no transforms to disable)
- Merch page uses `"use client"` directive (sessionStorage, interactivity)
- MIDI keyboard uses `"use client"` directive (Web Audio API, event listeners)

## Unchanged

- All existing terminal commands and sections
- All other pages (Collection, Player, NFT detail)
- Light mode homepage
- Navbar, Footer
- Theme toggle system
