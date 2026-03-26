# Lost Tapes — Spinning Cassette Tape Animation

## Overview

When a wallet-connected user owns a Lost Tape NFT, the player's album art area shows an animated SVG cassette tape with spinning reels instead of the standard track artwork. The cassette color changes per stem being played.

## Location

- **Component:** `src/components/player/CassetteTape.tsx`
- **Renders in:** `src/components/player/NowPlaying.tsx` — replaces the 200x200 (light) / 160x160 (dark) album art area
- **Ownership hook:** `src/hooks/useOwnsLostTape.ts`

## Visual Design

### Cassette Body
- Dark translucent body with visible tape window (matches 3D reference)
- Two cream-colored reels visible through the window
- Rounded rectangle shape with subtle highlights/reflections
- Small details: screw holes at corners, tape head opening at bottom
- Label area at top with stem name text

### Color per Stem
| Stem | Body Tint | Label |
|------|-----------|-------|
| Drums | `#85FF89` (green) | DRUMS |
| Vocals | `#F5D547` (yellow) | VOCALS |
| Guitars | `#FF6B9D` (pink) | GUITARS |
| Bass | `#FF4D4D` (red) | BASS |
| Full Stack | `#2A2A2E` (dark neutral) | FULL STACK |

### Reel Animation
- Left reel: rotates at 1.8s per revolution
- Right reel: rotates at 1.3s per revolution (faster, simulating tape transfer)
- Direction: both clockwise
- CSS `@keyframes` rotation, GPU-accelerated via `transform: rotate()`
- Smooth start: `animation-play-state` toggles between `running` and `paused`
- No abrupt jumps — CSS transition on play state change

## Behavior

### When to Show
1. User has wallet connected (`isConnected === true`)
2. User owns at least one Lost Tape NFT (checked via `useOwnsLostTape` hook)
3. Current track is from the Lost Tapes collection (`track.collection === "Lost Tapes"` or similar)

If any condition is false, render the standard album art.

### Play State
- `isPlaying === true` → reels spin
- `isPlaying === false` → reels stop (hold position, don't reset to 0)
- Transition between states is smooth (CSS handles this natively with `animation-play-state`)

### Stem Detection
- Current track's stem type determines cassette color
- Read from `currentTrack.attributes` or a `stem` field on the track data
- Default to "Full Stack" (dark neutral) if stem type is unknown

## Implementation

### New Files
1. **`src/components/player/CassetteTape.tsx`** — SVG cassette component
   - Props: `stem: string` (determines color), `isPlaying: boolean` (controls spin), `size?: number`
   - Pure presentational component, no hooks
   - SVG with two `<g>` groups for reels that get CSS rotation

2. **`src/hooks/useOwnsLostTape.ts`** — ownership check
   - For now: returns `{ ownsLostTape: true }` as a mock (no token ID yet)
   - Later: queries Hedera mirror node for Lost Tapes token ID
   - Returns `{ ownsLostTape: boolean, isLoading: boolean }`

### Modified Files
1. **`src/components/player/NowPlaying.tsx`**
   - Import `CassetteTape` and `useOwnsLostTape`
   - Import `useWallet` for connection check
   - Conditionally render `CassetteTape` instead of album art when conditions met
   - Pass `stem` from current track and `isPlaying` from player state

2. **`src/data/tracks.ts`**
   - Add `stem` field to Lost Tapes mock tracks (e.g. `stem: "drums"`, `stem: "vocals"`)

## Animation Standard

Per CLAUDE.md, all animations use spring physics. However, the reel rotation is a **continuous loop** — CSS `@keyframes` with `linear` timing is correct here (springs don't apply to infinite rotations). The cassette's entry/exit should use the standard fadeUp:

```
initial: { opacity: 0, y: 20, filter: "blur(4px)" }
animate: { opacity: 1, y: 0, filter: "blur(0px)" }
transition: { type: "spring", stiffness: 100, damping: 30 }
```

## Future Integration

When Lost Tapes token ID is minted:
1. Add token ID to `src/lib/hedera.ts`
2. Update `useOwnsLostTape` to query mirror node
3. Add Lost Tapes to the collection page filter tabs
4. Wire real audio stems to the player
