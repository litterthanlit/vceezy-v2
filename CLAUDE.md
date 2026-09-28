@AGENTS.md

# VCEEZY V2 — Design Language

## Light Mode (Default)

### Colors
- Background: `#FCFCFC` with subtle 80px square grid at 4% opacity
- Surface: `#FFFFFF`
- Text primary: `#1A1A1A`, secondary: `#6B6B6B`, muted: `#ABABAB`
- Borders: `rgba(0, 0, 0, 0.10)` — subtle, never heavy
- Accent: `#1A1A1A` (monochrome only, no color)
- Owned NFT glow: `rgba(0, 255, 65, 0.12)`

### Typography
- Font: Geist Sans everywhere (display, heading, body)
- Mono: Geist Mono
- Exception: macOS window chrome (Finder sidebar/toolbar/items, path & status bars) uses the native system font stack (`MAC_FONT` in `src/components/desktop/FinderChrome.tsx`) so it reads as real macOS. Window content stays Geist.
- Weight: medium at most, semibold for hero. Never bold.
- Headings: `text-3xl sm:text-4xl font-medium tracking-tight`
- Body: `text-base text-(--color-text-secondary) leading-relaxed`

### Shape
- Cards: `rounded-3xl` with `border border-black/[0.04] shadow-(--shadow-card)`
- Buttons: `rounded-full` (max radius, pill shape)
- Inputs: `rounded-xl`
- Panels: `rounded-2xl`

### Elevation
- Cards: `0 1px 2px rgba(0,0,0,0.03)`
- Hover: `0 4px 12px rgba(0,0,0,0.05)`
- No heavy drop shadows. Quiet luxury.

## Animation Standard

Every animation must follow this system. Do not deviate.

### fadeUp (primary pattern)
```
initial: { opacity: 0, y: 20, filter: "blur(4px)" }
whileInView: { opacity: 1, y: 0, filter: "blur(0px)" }
viewport: { once: true, margin: "-80px" }
transition: { type: "spring", stiffness: 100, damping: 30 }
```

### Stagger
- Lists/grids: `delay: i * 0.08`
- Never use `i * 0.05`, `i * 0.06`, or `i * 0.1`

### Hover (cards)
```
whileHover: { y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }
```

### Navbar
- `motion.nav` with `spring(300, 30)` for scroll-up reveal
- Hidden on scroll down, visible on scroll up

### Rules
- All springs, no cubic-bezier easing
- No `clipPath` animations (replaced with fadeUp + blur)
- No `scale` entry animations (use y + blur only)
- Always include `filter: "blur(4px)"` in initial state
- viewport margin always `-80px`

## Tailwind v4 syntax
- CSS-variable values use parentheses: `text-(--color-text-secondary)`, `border-(--color-border)`. The v3 form `text-[--var]` compiles to nothing in v4.

## Design Principles
- Monochrome only — no accent colors
- Subtle borders at ~10% opacity
- Off-white background, not pure white
- Clean, left-aligned sections
- Geist typography, never decorative fonts in light mode
- Quiet luxury — restrained, intentional, no visual noise
