# Archive Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `/archive` page — a data stream feed showing the full VCEEZY story (timeline, collections, artist, team) with scroll-triggered animations.

**Architecture:** A single page composed of reusable section components. Each "transmission" is a `TransmissionSection` wrapper with consistent header styling. Scroll animations via framer-motion `whileInView`. A decorative `DataGutter` runs on the left edge (desktop only). All components follow the existing terminal design system.

**Tech Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS 4, framer-motion, existing terminal primitives (TerminalPanel, TerminalButton, TerminalBadge)

**Spec:** `docs/superpowers/specs/2026-03-25-archive-page-design.md`

---

### Task 1: Archive Building Blocks

**Files:**
- Create: `src/components/archive/TransmissionSection.tsx`
- Create: `src/components/archive/StatChip.tsx`
- Create: `src/components/archive/NoiseSeparator.tsx`
- Create: `src/components/archive/AnimatedCounter.tsx`

- [ ] **Step 1: Create TransmissionSection**

`src/components/archive/TransmissionSection.tsx`:
- "use client" (uses framer-motion `whileInView`)
- Props: `id: string`, `codename: string`, `date: string`, `title: string`, `year: string`, `dotColor?: "accent" | "error"` (default "accent"), `children: React.ReactNode`
- Renders:
  - Wrapper `motion.section` with `whileInView={{ opacity: 1, y: 0 }}` from `initial={{ opacity: 0, y: 20 }}`, `viewport={{ once: true }}`. When `prefers-reduced-motion` (use `useReducedMotion` from framer-motion): set initial to `{{ opacity: 1, y: 0 }}` so no animation occurs.
  - Header row: `flex items-center gap-2 mb-4 pb-2 border-b border-border`
    - Pulsing dot: `w-1.5 h-1.5 rounded-full bg-accent` (or `bg-error` if `dotColor="error"`). CSS animation: `animate-pulse` from Tailwind (paused via `prefers-reduced-motion` media query in globals.css).
    - Label: `› transmission_${id} // ${codename}` in `text-[9px] tracking-[2px] text-text-muted uppercase font-body`
    - Date: right-aligned `text-[9px] tabular-nums` at `text-accent/10`
  - Title: `font-heading text-2xl text-accent tracking-[3px]`
  - Year: `text-[10px] text-text-muted tracking-[2px] uppercase mb-3`
  - Children below
- Uses `cn` from `@/lib/cn`
- Export as default

- [ ] **Step 2: Create StatChip**

`src/components/archive/StatChip.tsx`:
- "use client" (uses AnimatedCounter)
- Props: `value: string`, `label: string`
- Renders: `inline-flex items-center gap-2 border border-border-active px-3.5 py-1.5 mr-2 mb-2`
  - Value: `<AnimatedCounter value={value} />` in `font-heading text-xl text-accent`
  - Label: `text-[9px] text-text-muted uppercase tracking-[1px]`
- Export as default

- [ ] **Step 3: Create AnimatedCounter**

`src/components/archive/AnimatedCounter.tsx`:
- "use client"
- Props: `value: string` (can be numeric like "111" or text like "3D" or "∞")
- If value is purely numeric: use framer-motion `useInView` + `useMotionValue` + `useTransform` + `animate` to count from 0 to the number over 600ms when scrolled into view. Display with `toLocaleString()` for comma formatting.
- If value contains non-numeric characters: render statically (no counting animation)
- When `prefers-reduced-motion`: always render statically
- Wrap in a `<span>` with `tabular-nums`
- Export as default

- [ ] **Step 4: Create NoiseSeparator**

`src/components/archive/NoiseSeparator.tsx`:
- Server component (no "use client" needed — purely decorative)
- No props (or `className?: string`)
- Renders: `<div className="text-center py-4 text-[10px] tracking-[2px] text-accent/[0.06] select-none overflow-hidden" aria-hidden="true">░░▒▒▓▓████▓▓▒▒░░░░▒▒▓▓████▓▓▒▒░░░░▒▒▓▓████▓▓▒▒░░</div>`
- Export as default

- [ ] **Step 5: Verify build**

```bash
npm run build 2>&1 | tail -15
```
Expected: PASS (components exist but aren't imported by any page yet)

- [ ] **Step 6: Commit**

```bash
git add src/components/archive/
git commit -m "feat: archive building blocks — TransmissionSection, StatChip, AnimatedCounter, NoiseSeparator"
```

---

### Task 2: DataGutter + StemFlow + CrewCard

**Files:**
- Create: `src/components/archive/DataGutter.tsx`
- Create: `src/components/archive/StemFlow.tsx`
- Create: `src/components/archive/CrewCard.tsx`

- [ ] **Step 1: Create DataGutter**

`src/components/archive/DataGutter.tsx`:
- "use client" (needs reduced-motion check)
- No props
- Fixed left strip: `fixed top-12 left-0 bottom-0 w-12 border-r border-border overflow-hidden pointer-events-none z-10 hidden lg:block`
- Inside: a `<div>` with monospace scrolling text content:
  ```
  0x4F2A\nB7C1\n0021\nFF89\nHBAR\n0.0.8\n4729\nNFTS\n1111\nV1V2\nLOST\nTAPE\nSTEM\nDRUM\nVOCL\nGUIT\nFULL\n0xFF\nHBAR\n2021\n2022\n2023\n2024\n2025\nFREQ\n0001\n0047\n0111\nVCNZ\nHIP9\nLIFT\nOFF_
  ```
  Duplicated (so scrolling loops seamlessly)
- Style: `text-[8px] leading-relaxed text-accent/[0.08] whitespace-pre p-1`
- CSS animation: `@keyframes scroll-gutter { 0% { transform: translateY(0); } 100% { transform: translateY(-50%); } }` with `animation: scroll-gutter 60s linear infinite`
- Define the keyframe via a `<style>` tag in the component
- When `prefers-reduced-motion`: `animation: none` (static text)
- Export as default

- [ ] **Step 2: Create StemFlow**

`src/components/archive/StemFlow.tsx`:
- Server component (no interactivity)
- No props
- Renders 4 stem steps in a vertical flow:
  - Each step: `flex items-center gap-3 px-3.5 py-2.5 border border-border`
    - Number: `text-[9px] text-text-muted tabular-nums min-w-[16px]`
    - Name: `text-[10px] text-text-secondary flex-1`
    - Label: `text-[9px] text-text-muted uppercase tracking-[1px]`
  - Between steps: `<div className="text-center text-accent/10 text-[10px] py-0.5">↓</div>`
  - Steps data:
    1. `01` | Foundation — Drums | base layer
    2. `02` | The Voice Arrives — Vocals | + vocals
    3. `03` | The Groove Takes Shape — Guitars | + guitars
    4. `04` | Full Energy Unlocks — Full Stack | complete
- Export as default

- [ ] **Step 3: Create CrewCard**

`src/components/archive/CrewCard.tsx`:
- Server component
- Props: `name: string`, `role: string`, `bio: string`
- Renders: `border border-border p-3.5`
  - Name: `text-[11px] text-accent mb-0.5`
  - Role: `text-[9px] text-text-muted uppercase tracking-[1px] mb-2`
  - Bio: `text-[10px] text-text-secondary leading-relaxed opacity-70`
- Uses `cn`
- Export as default

- [ ] **Step 4: Verify build**

```bash
npm run build 2>&1 | tail -15
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/archive/
git commit -m "feat: archive components — DataGutter, StemFlow, CrewCard"
```

---

### Task 3: Archive Page + Navbar Update

**Files:**
- Create: `src/app/(app)/archive/page.tsx`
- Modify: `src/components/layout/Navbar.tsx`

- [ ] **Step 1: Create the archive page**

`src/app/(app)/archive/page.tsx`:
- Server component with metadata export: `title: "Archive | VCEEZY"`, `description: "The VCEEZY transmission log — journey from 2021 to the future"`
- Import all archive components: `TransmissionSection`, `StatChip`, `NoiseSeparator`, `DataGutter`, `StemFlow`, `CrewCard`, `TerminalButton`

Layout:
```tsx
<>
  <DataGutter />
  <div className="max-w-[800px] mx-auto px-4 sm:px-6 pt-16 pb-16 lg:ml-[72px] lg:mr-auto">
    {/* Page header */}
    <div className="text-center mb-12">
      <h1 className="font-heading text-4xl text-accent tracking-[6px] mb-2 text-balance">ARCHIVE</h1>
      <p className="text-[10px] text-text-muted tracking-[3px] uppercase">transmission log // vceezy data stream</p>
    </div>

    {/* TRANSMISSION_001 — GENESIS */}
    <TransmissionSection id="001" codename="genesis" date="2021.11.12" title="THE FIRST TRANSMISSION" year="2021 — V1 COLLECTION">
      <p className="text-[11px] text-text-secondary leading-relaxed mb-4 text-pretty">
        Founded in 2021 as the first music NFT community on Hedera. VCEEZY pioneered new ways for artists to connect directly with fans. Released November 12, 2021, V1 was one of the first NFT collections minted on Hedera. 10 "Classic" designs with 10 editions each. 10 animated "Ultra Rare" 1/1s. "The One," the ultimate fusion of every design. Sold out instantly. 25 numbered "VIP Membership" CDs in silver and green granted exclusive access. The "YGMI" airdrop followed, with only 15 ever minted.
      </p>
      <div>
        <StatChip value="111" label="pieces" />
        <StatChip value="10" label="ultra rares" />
        <StatChip value="25" label="VIP CDs" />
      </div>
    </TransmissionSection>

    <NoiseSeparator />

    {/* TRANSMISSION_002 — EXPANSION */}
    <TransmissionSection id="002" codename="expansion" date="2022.10.26" title="EXPANSION OF THE UNIVERSE" year="2022 — V2 COLLECTION">
      <p className="text-[11px] text-text-secondary leading-relaxed mb-4 text-pretty">
        The first 500 of a 1,000-piece collection. Each 3D handcrafted NFT combined clean design with bold storytelling, expanding the VCEEZY universe. Even through an unexpected Hedera network outage, V2 sold out within minutes. V2 didn't just expand the universe. It proved the signal could not be stopped.
      </p>
      <div>
        <StatChip value="1000" label="total pieces" />
        <StatChip value="3D" label="handcrafted" />
      </div>
    </TransmissionSection>

    <NoiseSeparator />

    {/* TRANSMISSION_003 — LIFTOFF */}
    <TransmissionSection id="003" codename="liftoff" date="2023" title="THE LIFTOFF" year="2023 — LIVE FREQUENCIES">
      <p className="text-[11px] text-text-secondary leading-relaxed mb-4 text-pretty">
        The first ever token-gated concert series on Hedera. Hosted in person by Vcente! in collaboration with HGraph Punks. Featured Grammy-nominated Nikki Flores and Heartbreak Alumni. Exclusive access, live music, and next generation experiences for holders only.
      </p>
      <div>
        <StatChip value="1st" label="token-gated on hedera" />
      </div>
    </TransmissionSection>

    <NoiseSeparator />

    {/* TRANSMISSION_004 — STANDARD */}
    <TransmissionSection id="004" codename="standard" date="2024" title="HIP-920" year="2024 — SETTING THE STANDARD">
      <p className="text-[11px] text-text-secondary leading-relaxed text-pretty">
        Co-authored HIP-920, the first music NFT metadata standard on Hedera. Established the framework for transparent royalties, credits, and creative ownership across the network. Hosted private Discord Q&As with Nikki Flores and Heartbreak Alumni, giving collectors direct access to artists in authentic, unfiltered conversations.
      </p>
    </TransmissionSection>

    <NoiseSeparator />

    {/* TRANSMISSION_005 — LOST TAPES */}
    <TransmissionSection id="005" codename="lost_tapes" date="2025" title="LOST TAPES" year="2025 — DYNAMIC MUSIC">
      <p className="text-[11px] text-text-secondary leading-relaxed mb-4 text-pretty">
        Music has been static for centuries. LOST TAPES changes that. Fans and collectors step inside the creative process, collaborating with Vcente! and select artists to unlock tracks that evolve in real time. Songs exist as stems waiting to be discovered. Collect, combine, and complete them to bring the full song to life.
      </p>
      <StemFlow />
      <div className="mt-4">
        <StatChip value="∞" label="evolving" />
        <StatChip value="5" label="stem layers" />
      </div>
    </TransmissionSection>

    <NoiseSeparator />

    {/* OPERATOR FILE — VCENTE! */}
    <TransmissionSection id="006" codename="vcente!" date="CLASSIFIED" title="VCENTE!" year="FOUNDER // ARTIST // PRODUCER" dotColor="error">
      <div className="border border-border-active p-5 mb-4">
        <div className="space-y-1">
          {[
            ["Status", "Multi-platinum, #1 Billboard"],
            ["Credits", "Rihanna, and more"],
            ["Founded", "VCEEZY, 2021"],
            ["Standard", "HIP-920 co-author"],
            ["Mission", "Challenge the status quo. Design the music of tomorrow."],
          ].map(([key, val]) => (
            <div key={key} className="flex gap-3 text-[10px]">
              <span className="text-text-muted uppercase tracking-[1px] text-[9px] min-w-[80px] shrink-0">{key}:</span>
              <span className="text-text-secondary">{val}</span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-text-secondary leading-relaxed mt-4 pt-4 border-t border-border text-pretty">
          After years inside the traditional system, he saw where music stopped evolving — where creativity became formula and connection faded. In 2021, he founded VCEEZY, a living music universe born on Planet Vercury, where music evolves, artists own their art and fans become part of the experience. And you're invited.
        </p>
      </div>
    </TransmissionSection>

    <NoiseSeparator />

    {/* CREW MANIFEST */}
    <TransmissionSection id="007" codename="crew" date="6 ACTIVE" title="CREW" year="THE TEAM">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <CrewCard name="BATTY HATTIE" role="V1 Artist" bio="OG day one. Peak British energy. Makes unhinged GIFs and talks spotted dick like it's a personality trait." />
        <CrewCard name="FISHWALLET" role="Community Manager" bio="Meme engine, audiophile carpenter, backyard farmer. If he's not building something, he's dropping a pun no one asked for." />
        <CrewCard name="R3N_LY!" role="Mod / Collaborator" bio="OG, music fiend, HGraph Punk co-founder, Philly cat whisperer. GO BIRDS!" />
        <CrewCard name="LITT" role="Mod / Visual Artist" bio="Website architect, Discord guardian, LOST TAPES font mastermind. Mention Clipse or Kanye and he breaks from the matrix." />
        <CrewCard name="FRESH" role="Moderator" bio="VCEEZY OG, sushi and crypto obsessive. Posts stickers like an Olympic sport." />
        <CrewCard name="ANN" role="3D Artist" bio="Mysterious wizard behind V2 and LOST TAPES. No one really knows her… which only makes her art hit harder." />
      </div>
    </TransmissionSection>

    <NoiseSeparator />

    {/* SIGNAL PARTNERS */}
    <TransmissionSection id="008" codename="signal_partners" date="" title="COLLABORATORS" year="SIGNAL PARTNERS">
      <div className="space-y-1 text-[10px]">
        {[
          ["Batty Hattie", "V1/V2 art collaborator"],
          ["Ann Retro", "V2 art collaborator"],
          ["Ethan Avila", "V2 art collaborator"],
          ["Turtle Moon", "Launch collaborator"],
          ["HGraph Punks", "The Liftoff & VCEEZY Punks"],
        ].map(([name, role]) => (
          <div key={name} className="flex gap-3">
            <span className="text-text-secondary">{name}</span>
            <span className="text-text-muted">— {role}</span>
          </div>
        ))}
      </div>
    </TransmissionSection>

    {/* FOOTER CTA */}
    <div className="text-center pt-16 pb-8 border-t border-border mt-12">
      <h2 className="font-display text-base text-accent tracking-[4px] mb-3">ENTER THE UNIVERSE</h2>
      <p className="text-[10px] text-text-muted tracking-[2px] mb-6">experience the future of music. join the sonic journey.</p>
      <TerminalButton href="/player" variant="accent">TAP IN →</TerminalButton>
      <p className="text-[10px] text-accent/[0.12] italic mt-8 tracking-[1px]">the next transmission is loading. only those tuned in will hear it first.</p>
    </div>
  </div>
</>
```

- [ ] **Step 2: Update Navbar with ARCHIVE link**

Read `src/components/layout/Navbar.tsx`. Add a third nav link:
- Text: "ARCHIVE"
- Href: `/archive`
- Same styling as existing PLAYER and COLLECTION links
- Active state detection via `usePathname` (same pattern as existing links)

- [ ] **Step 3: Verify build**

```bash
npm run build 2>&1 | tail -15
```
Expected: PASS with `/archive` route appearing:
```
Route (app)
├ ○ /
├ ○ /archive
├ ○ /collection
├ ƒ /nft/[id]
└ ○ /player
```

- [ ] **Step 4: Verify page renders**

Visit `http://localhost:4000/archive` — should show all 8 transmission sections, stat chips, stem flow, crew grid, noise separators, data gutter on desktop, and footer CTA.

- [ ] **Step 5: Commit**

```bash
git add src/app/\(app\)/archive/ src/components/layout/Navbar.tsx
git commit -m "feat: archive page — full VCEEZY data stream with timeline, collections, team"
```
