# VCEEZY Terminal Redesign

## Problem

The initial landing page uses generic AI marketing patterns (Hero/About/Features/CTA sections, glassmorphism cards, neon gradients). It looks like every other crypto project. VCEEZY needs an identity that communicates "evolution" and "living digital organism" — not "template."

## Solution

Redesign the entire app as a retro-futuristic terminal interface. Every page looks like you're operating a music system from the future. The entry point is a boot sequence portal. The core experience is a full-screen music player. System-adjusted light/dark theming.

## Prerequisites

Install before implementation:
```bash
npm install clsx tailwind-merge
```

## Design System

### Colors

Dark mode (WCAG AA compliant):
- Background: `#0c0c0f`
- Surface: `#111116`
- Accent (bright green): `#85FF89`
- Text primary: `#85FF89` (12.8:1 on bg — passes AAA)
- Text secondary: `rgba(133, 255, 137, 0.6)` (~5.2:1 — passes AA)
- Text muted: `rgba(133, 255, 137, 0.35)` (~3.1:1 — decorative/labels only, not for essential content)
- Borders: `rgba(133, 255, 137, 0.08)`
- Error/glitch accent: `#FF006E`

Light mode (WCAG AA compliant):
- Background: `#f4f1ec` (warm paper)
- Surface: `#ebe8e2`
- Accent (dark green): `#2b6940` (darkened from #378350 — 5.3:1 on bg, passes AA)
- Text primary: `#1a1a1a` (15.2:1 — passes AAA)
- Text secondary: `#3d7a52` (~4.6:1 — passes AA)
- Text muted: `rgba(55, 131, 80, 0.55)` (~3.0:1 — decorative/labels only)
- Borders: `rgba(55, 131, 80, 0.12)`
- Error accent: `#c4003a`

Theme implementation: CSS custom properties in `@theme inline` block (Tailwind 4 syntax) with `@media (prefers-color-scheme: dark/light)` overrides on `:root`. This allows both Tailwind utility classes (`text-accent`, `bg-surface`) and raw `var()` usage.

### Typography

- Logo/display: `Press Start 2P` (pixel bitmap font)
- Headings: `VT323` (terminal font)
- Body/UI: `JetBrains Mono` (clean monospace)
- All text is monospace. No sans-serif anywhere.

### z-index Scale

- `z-10`: CRT scan lines, vignette overlays
- `z-20`: Page content
- `z-30`: Navbar
- `z-40`: StatusBar / PlayerBar
- `z-50`: Dropdowns, popovers (wallet menu)

### Baseline-UI Constraints

- No `backdrop-filter` on any surface
- No glow effects as primary affordances (decorative only, dark mode only)
- `h-dvh` not `h-screen`
- `text-balance` on headings, `text-pretty` on body
- `tabular-nums` on all numeric data
- Only animate `transform` and `opacity`
- Respect `prefers-reduced-motion` — pause all looping animations; one-shot sequences appear instantly
- No custom easing curves — use Tailwind defaults
- Use `cn` utility (`clsx` + `tailwind-merge`) for class logic
- Accessible primitives for keyboard/focus behavior
- `safe-area-inset` on fixed elements
- Fixed z-index scale (defined above)
- Fixed-position bars use solid opaque backgrounds (no blur, no transparency)

### Visual Effects

- CRT scan lines: very subtle repeating-linear-gradient, dark mode only
- Soft vignette: radial-gradient darkening edges, dark mode only
- Glitch: RGB split on logo using `::before`/`::after` pseudo-elements with clip-path
- Blinking cursor: CSS `step-end` animation on status text

## Pages

### 1. Portal (`/`)

Full-screen boot sequence entry point. No shared Navbar or Footer — uses a separate route group layout `(portal)/layout.tsx` that renders only `<WalletProvider>` (no Navbar, no PlayerBar, no Footer).

**Layout**: Centered vertically. Full viewport (`h-dvh`).

**Elements**:
- Top-left corner: system label `SYS_VCEEZY_V2` in muted text
- Center: "VCEEZY" logo in `Press Start 2P`, large (`clamp(36px, 8vw, 72px)`)
  - Dark mode: green glow text-shadow, RGB glitch pseudo-elements
  - Light mode: solid dark green, no glow
- Below logo: "a limitless music experience" subtitle
- Below subtitle: "Enter →" button (border-only, monospace, hover brightens)
- Bottom: two panels in a grid
  - Left panel "System Log": project metadata (Project, Genre, Type, Music, Net, Status)
  - Right panel "About Project": description text about VCEEZY as a living organism
- Bottom status bar: "› initializing audio streams_" with blinking cursor

**Boot sequence animation** (first load only, respects `prefers-reduced-motion`):
- "First load" determined by `sessionStorage.getItem('vceezy_booted')`. If set, skip animation and show portal instantly.
- When `prefers-reduced-motion` is active: all elements appear immediately with no animation.
- Normal sequence:
  1. Screen blank for 300ms
  2. Status lines type out one by one (transform: translateY + opacity)
  3. Logo glitches in — rapid opacity flicker, then solid
  4. Subtitle fades up
  5. Bottom panels slide up (transform: translateY)
  6. Enter button fades in last
  7. Set `sessionStorage.setItem('vceezy_booted', '1')`
  8. Total duration: ~3 seconds

**Enter button**: navigates to `/player`

### 2. Player (`/player`)

The core experience. 3-column terminal layout. Uses the shared `(app)/layout.tsx` with Navbar + PlayerBar.

**Nav links** (updated): PLAYER | COLLECTION (remove "About", add "Player" as primary)

**Layout**: Fixed nav top, 3-column main area, status bar bottom.

**Left column — Track list** (260px):
- Header: "archive // tracks"
- List of tracks from mock data
- Active track highlighted with `▶` indicator
- Each row: number, title, duration (tabular-nums)
- Click to play

**Center column — Now playing**:
- Album art placeholder (bordered square, ASCII art inside)
- Waveform: 30 individual `div` bars, each 2px wide with 3px gap. Heights driven by staggered `animation-delay` on a `scaleY` keyframe. When `prefers-reduced-motion` is active, bars render at static varying heights (no animation). When paused, bars settle to low uniform height.
- Track title in `VT323` font
- Artist name in muted text
- Progress bar: 1px line, filled portion, dot indicator
- Time display: current / total (tabular-nums)
- Transport controls: previous, play/pause, next (circle button for play)

**Right column — Metadata** (240px):
- "NFT Data" section: Token ID, Serial, Edition, Rarity badge
- "Track Info" section: BPM, Genre, Duration
- "Ownership" section: Price (highlighted in accent), Owner, Mint date
- "Attributes" section: renders whatever `track.attributes` contains (dynamic key-value pairs)
- "Mint NFT →" button at bottom

**Bottom status bar** (fixed, solid `var(--bg)` background, no blur):
- Playing status with blinking cursor
- Current track name
- Transport controls (compact)
- Volume indicator

**Empty state**: When no track is loaded, center column shows "Select a track from the archive" in muted text. Controls are disabled.

**Responsive behavior**:
- `>= 1024px`: 3-column layout as described
- `768px - 1023px`: 2 columns — track list collapses into a horizontal scrollable row above the now-playing area. Metadata moves below now-playing.
- `< 768px`: Single column — Now Playing on top (primary experience), Track list below as a scrollable list, Metadata in a collapsible "Details" section. Bottom status bar remains fixed.

### 3. Collection (`/collection`)

NFT grid styled as a data/file listing. Uses shared `(app)/layout.tsx`.

**Layout**: Nav top, content area with filter bar.

**Filter bar**: Row of filter pills for rarity (All, Common, Rare, Legendary, Cosmic). Sort dropdown.

**Grid**: Responsive — 1 col mobile, 2 col sm, 3 col md, 4 col lg. Each card is a bordered panel:
- Album art (square)
- Title + artist
- Price in HBAR
- Rarity badge
- Click navigates to `/nft/[id]`

Cards use the terminal panel style (border, no shadows, monospace text). No glassmorphism. No glow on cards.

### 4. NFT Detail (`/nft/[id]`)

Terminal data readout for a single NFT. Uses shared `(app)/layout.tsx`.

**Layout**: 2-column on desktop (>= 1024px), stacked on mobile.

**Left**: Album art in bordered frame. Play button overlay.

**Right**: Terminal-style data readout:
- Title in `VT323`
- Artist
- Description
- NFT metadata grid (token, serial, edition, rarity, mint date)
- Price + "Mint This NFT →" button
- Attributes as key-value pairs (from `track.attributes`)

**Bottom**: "More from archive" — horizontal scroll of related NFT cards.

## App Structure (Route Groups)

```
src/app/
  (portal)/
    layout.tsx          # Minimal: WalletProvider only, no nav/player
    page.tsx            # Portal boot sequence
  (app)/
    layout.tsx          # Full chrome: Navbar + PlayerBar + WalletProvider + PlayerProvider
    player/
      page.tsx          # Main player experience
    collection/
      page.tsx          # NFT grid
    nft/[id]/
      page.tsx          # NFT detail
  layout.tsx            # Root: fonts, globals.css, html/body tags only
  globals.css
```

## Components to Build

### Terminal primitives (replace current glassmorphism components)
- `TerminalPanel` — bordered container with optional header label
- `TerminalButton` — border-only button, monospace, hover brightens
- `TerminalBadge` — small status pill (for rarity, network, etc.)
- `StatusText` — text with optional blinking cursor

### Layout
- `Navbar` — logo + nav links (PLAYER, COLLECTION) + wallet button, terminal styled
- `StatusBar` — fixed bottom, solid bg, playback status

### Player
- `PlayerBar` — persistent bottom status bar (replaces current)
- `Waveform` — 30 CSS `div` bars with staggered `scaleY` animation
- `TrackList` — left panel track listing
- `NowPlaying` — center panel with art, controls, progress
- `MetadataPanel` — right panel NFT data

### Portal
- `Portal` — full portal page with boot sequence
- `BootSequence` — animation controller (sessionStorage gate, reduced-motion check)

### Wallet
- `ConnectButton` — terminal-styled wallet connection
- `WalletProvider` / `useWallet` — keep existing logic, restyle UI

## Files to Modify

**Delete entirely**:
- `src/components/ui/GlassCard.tsx`
- `src/components/ui/GlowButton.tsx`
- `src/components/ui/NeonText.tsx`
- `src/components/landing/Hero.tsx`
- `src/components/landing/About.tsx`
- `src/components/landing/Features.tsx`
- `src/components/landing/CTA.tsx`
- `src/components/player/MusicPlayer.tsx` (functionality split across NowPlaying, TrackList, MetadataPanel)
- `src/components/layout/Footer.tsx` (no footer in terminal design)

**Rewrite with new design**:
- `src/app/globals.css` — new theme tokens with `@theme inline`, terminal styles
- `src/app/layout.tsx` — root layout: fonts only (no nav/player chrome)
- `src/app/collection/page.tsx` — terminal grid (moves to `(app)/collection/`)
- `src/app/nft/[id]/page.tsx` — terminal data readout (moves to `(app)/nft/[id]/`)
- `src/components/layout/Navbar.tsx` — terminal nav
- `src/components/player/PlayerBar.tsx` — terminal status bar
- `src/components/player/Waveform.tsx` — CSS bars (replaces canvas)
- `src/components/collection/NFTCard.tsx` — terminal card
- `src/components/collection/NFTGrid.tsx` — terminal grid
- `src/components/wallet/ConnectButton.tsx` — terminal button

**New files**:
- `src/app/(portal)/layout.tsx` — minimal layout for portal
- `src/app/(portal)/page.tsx` — portal page
- `src/app/(app)/layout.tsx` — full chrome layout
- `src/app/(app)/player/page.tsx` — main player page
- `src/components/portal/Portal.tsx` — boot sequence UI
- `src/components/portal/BootSequence.tsx` — animation controller
- `src/components/ui/TerminalPanel.tsx`
- `src/components/ui/TerminalButton.tsx`
- `src/components/ui/TerminalBadge.tsx`
- `src/components/ui/StatusText.tsx`
- `src/components/player/TrackList.tsx`
- `src/components/player/NowPlaying.tsx`
- `src/components/player/MetadataPanel.tsx`
- `src/lib/cn.ts` — `clsx` + `tailwind-merge` utility

**Update (prune dead UI types)**:
- `src/lib/types.ts` — remove `GlowColor`, `ButtonVariant`, `ButtonSize`, `NeonTextVariant`, `HeadingTag`

**Keep logic as-is** (restyle consumers only):
- `src/data/tracks.ts`
- `src/lib/hedera.ts`
- `src/lib/wallet.ts`
- `src/hooks/usePlayer.tsx`
- `src/hooks/useWallet.tsx`
- `src/hooks/useNFTs.ts`

## Verification

1. `npm run build` passes with zero errors
2. Portal page (`/`) renders boot sequence animation on first load
3. Boot sequence skips on reload (sessionStorage gate)
4. Boot sequence skips entirely when `prefers-reduced-motion` is active
5. "Enter →" navigates to `/player`
6. Portal has no Navbar or PlayerBar (route group isolation)
7. Player page: 3-column layout, track list works, controls functional
8. Player page: empty state shown when no track selected
9. Collection page: grid renders, filter/sort works, cards link to detail
10. NFT detail: data readout renders, mint button visible
11. Light/dark mode switches correctly with system preference
12. `prefers-reduced-motion` disables all looping animations
13. All interactive elements keyboard accessible
14. Responsive: player collapses gracefully at 768px and below
15. Responsive: collection grid collapses to 1 column on mobile
16. No `backdrop-filter` used anywhere
17. All text-secondary content meets WCAG AA contrast (4.5:1)
