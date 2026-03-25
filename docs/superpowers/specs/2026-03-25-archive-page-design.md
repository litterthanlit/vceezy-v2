# VCEEZY Archive Page — Data Stream

## Problem

The terminal app has a portal, player, and NFT collection grid — but no way to tell the VCEEZY story. The rich history (2021-2025), collection details (V1, V2, Lost Tapes), artist bio, team, and concert series all live on the Framer site with no equivalent in the terminal app.

## Solution

A single `/archive` page that presents the full VCEEZY story as a "data stream" — a continuous vertical feed of transmissions being decoded in real-time as you scroll. Each section feels like intercepting a signal. Content flows with scroll-triggered animations, counting stats, and atmospheric separators.

## Navigation

Update nav links from `PLAYER | COLLECTION` to `PLAYER | COLLECTION | ARCHIVE`.

## Design Patterns

Draws from:
- **Linear** — tight negative letter-spacing on headings, precision data display, developer-focused dark aesthetic
- **Vercel** — terminal-inspired precision, tabular-nums, slashed zero config
- **Baseline-UI** — no backdrop-filter, prefers-reduced-motion support, text-balance/text-pretty, only animate transform + opacity
- **CLI-UI** — terminal panel patterns, monospace throughout, border-based containers

## Page Structure

### Route
`/archive` under the `(app)` route group: `src/app/(app)/archive/page.tsx`

### Layout
- Max-width `800px` centered, with a thin data gutter on the left edge (desktop only)
- `pt-16 pb-16` for nav/player clearance
- Page header: "ARCHIVE" in `font-heading`, subtitle "transmission log // vceezy data stream"

### Data Gutter (Desktop Only)
- Fixed thin strip (`48px` wide) on the left edge, below the navbar
- Contains slowly scrolling monospace text (hex values, keywords like `HBAR`, `NFTS`, `1111`, `VCNZ`, `STEM`)
- `text-[8px]` at very low opacity (`opacity-[0.08]`)
- CSS animation: `translateY` scroll loop, 60s duration
- Hidden below `lg` breakpoint
- `pointer-events: none`
- When `prefers-reduced-motion`: static, no scroll animation

### Transmission Sections

Each section uses a consistent structure:

**Transmission header row:**
- Green pulsing dot (6px, CSS animation, pauses in reduced-motion)
- Label: `› transmission_NNN // codename` in `text-[9px] text-text-muted uppercase tracking-[2px]`
- Right-aligned date: `YYYY.MM.DD` in `tabular-nums text-[9px]` at very low opacity

**Content:**
- Title: `font-heading text-2xl text-accent tracking-[3px]`
- Year/subtitle: `text-[10px] text-text-muted tracking-[2px] uppercase`
- Body: `text-[11px] text-text-secondary leading-relaxed`
- Stats: inline bordered chips with large `font-heading` number + small label

**Separator between sections:**
- Row of block characters `░▒▓█` in very low opacity (`text-accent/[0.06]`)
- Centered, decorative

**Scroll animation (framer-motion `whileInView`):**
- Each transmission fades in: `opacity: 0→1, y: 20→0`
- `once: true` (only animate first time)
- Stats numbers animate with a counter effect (count from 0 to final value over 600ms)
- Disabled when `prefers-reduced-motion` is active (elements appear instantly)

### Section Content

#### TRANSMISSION_001 // GENESIS (2021)
- Title: "THE FIRST TRANSMISSION"
- Year: "2021 — V1 COLLECTION"
- Body: V1 story — first music NFT community on Hedera, 111 pieces, 10 Classics × 10 editions, 10 animated Ultra Rare 1/1s, "The One," sold out instantly on Discord, 25 VIP CDs, YGMI airdrop (15 minted)
- Stats: `111` pieces, `10` ultra rares, `25` VIP CDs

#### TRANSMISSION_002 // EXPANSION (2022)
- Title: "EXPANSION OF THE UNIVERSE"
- Year: "2022 — V2 COLLECTION"
- Body: V2 story — 500 of 1,000 handcrafted 3D NFTs, sold out within minutes through Hedera network outage
- Stats: `1,000` total pieces, `3D` handcrafted

#### TRANSMISSION_003 // LIFTOFF (2023)
- Title: "THE LIFTOFF"
- Year: "2023 — LIVE FREQUENCIES"
- Body: First token-gated concert series on Hedera, hosted by Vcente!, with HGraph Punks, Grammy-nominated Nikki Flores, Heartbreak Alumni
- Stats: `1st` token-gated on Hedera

#### TRANSMISSION_004 // STANDARD (2024)
- Title: "HIP-920"
- Year: "2024 — SETTING THE STANDARD"
- Body: Co-authored HIP-920, first music NFT metadata standard. Hosted private Discord Q&As with artists.
- No stats chip needed

#### TRANSMISSION_005 // LOST_TAPES (2025)
- Title: "LOST TAPES"
- Year: "2025 — DYNAMIC MUSIC"
- Body: First dynamic Web3 music experience. Fans step inside the creative process. Collect stems, combine, evolve tracks.
- **Stem progression flow**: vertical sequence of 4 bordered rows connected by `↓` arrows:
  1. `01` — Foundation — Drums — `base layer`
  2. `02` — The Voice Arrives — Vocals — `+ vocals`
  3. `03` — The Groove Takes Shape — Guitars — `+ guitars`
  4. `04` — Full Energy Unlocks — Full Stack — `complete`
- Stats: `∞` evolving, `5` stem layers

#### OPERATOR_FILE // VCENTE!
- Transmission dot color: `text-error` (red/pink — classified)
- Right-aligned ID: "CLASSIFIED"
- Title: "VCENTE!"
- Year: "FOUNDER // ARTIST // PRODUCER"
- Dossier panel (bordered, slightly brighter border `border-border-active`):
  - Status: Multi-platinum, #1 Billboard
  - Credits: Rihanna, and more
  - Founded: VCEEZY, 2021
  - Standard: HIP-920 co-author
  - Mission: "Challenge the status quo. Design the music of tomorrow."
- Bio paragraph below dossier

#### CREW_MANIFEST
- Title: "CREW"
- Year: "THE TEAM"
- Right-aligned: "6 ACTIVE"
- 2-column grid (`grid-cols-1 md:grid-cols-2 gap-3`) of crew cards:
  - Each card: bordered panel, name in `text-accent`, role in muted uppercase, bio paragraph
  - Team members: Batty Hattie, Fishwallet, R3N_LY!, Litt, Fresh, Ann (with their personality bios from the content doc)

#### SIGNAL_PARTNERS
- Simple section with collaborator list: Batty Hattie (V1/V2 art), Ann Retro (V2 art), Ethan Avila (V2 art), Turtle Moon (launch), HGraph Punks (The Liftoff & Punks)

### Footer CTA
- Centered section at bottom with top border
- "ENTER THE UNIVERSE" in `font-display text-base text-accent tracking-[4px]`
- Subtitle: "experience the future of music. join the sonic journey."
- "TAP IN →" TerminalButton linking to `/player`
- Quote below: "the next transmission is loading. only those tuned in will hear it first." in very low opacity italic

## Components

### New Components
- `src/components/archive/TransmissionSection.tsx` — Reusable wrapper: dot + header + title + year + children. Props: `id`, `codename`, `date`, `title`, `year`, `dotColor?`, `children`
- `src/components/archive/StatChip.tsx` — Bordered inline stat: large number + small label. Props: `value`, `label`, `animate?`
- `src/components/archive/NoiseSeparator.tsx` — Decorative `░▒▓█` row
- `src/components/archive/DataGutter.tsx` — Fixed left sidebar with scrolling data text
- `src/components/archive/StemFlow.tsx` — Vertical stem progression for Lost Tapes section
- `src/components/archive/CrewCard.tsx` — Team member card
- `src/components/archive/AnimatedCounter.tsx` — Number that counts up from 0 on view

### Modified Components
- `src/components/layout/Navbar.tsx` — Add "ARCHIVE" nav link

### Page
- `src/app/(app)/archive/page.tsx` — Server component with metadata, renders all sections

## Files Summary

**Create:**
- `src/app/(app)/archive/page.tsx`
- `src/components/archive/TransmissionSection.tsx`
- `src/components/archive/StatChip.tsx`
- `src/components/archive/NoiseSeparator.tsx`
- `src/components/archive/DataGutter.tsx`
- `src/components/archive/StemFlow.tsx`
- `src/components/archive/CrewCard.tsx`
- `src/components/archive/AnimatedCounter.tsx`

**Modify:**
- `src/components/layout/Navbar.tsx` — Add ARCHIVE link

## Verification

1. `npm run build` passes
2. `/archive` renders all 8 sections with correct content
3. Scroll-triggered animations work (elements fade in on scroll)
4. Stat numbers animate (count up from 0)
5. Data gutter scrolls on desktop, hidden on mobile
6. Noise separators render between sections
7. Stem flow shows 4 connected steps for Lost Tapes
8. Crew grid is 2-col on desktop, 1-col on mobile
9. "TAP IN" button navigates to `/player`
10. Nav shows PLAYER | COLLECTION | ARCHIVE with active state
11. `prefers-reduced-motion` disables all scroll animations and gutter scroll
12. Light/dark mode works correctly
