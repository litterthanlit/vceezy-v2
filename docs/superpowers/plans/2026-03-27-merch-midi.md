# Merch Store + MIDI Keyboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add password-gated merch store page and interactive MIDI keyboard to the Vercury dark mode terminal.

**Architecture:** Two new terminal commands (`merch` and `midi`) added to the existing command registry. `merch` triggers an inline password prompt then navigates to a new `/merch` page. `midi` renders an inline playable keyboard using Web Audio API. The merch page has its own access gate via sessionStorage for direct URL visitors.

**Tech Stack:** React 19, Next.js 16, Framer Motion, Tailwind CSS 4, Web Audio API, TypeScript

**Spec:** `docs/superpowers/specs/2026-03-27-merch-midi-design.md`

**Key files to read before starting:**
- `CLAUDE.md` — animation standard (spring 100/30, fadeUp + blur)
- `AGENTS.md` — Next.js 16 breaking changes
- `src/components/terminal/TerminalPrompt.tsx` — COMMANDS array and CommandScript type
- `src/components/terminal/DarkTerminal.tsx` — orchestrator, handleExecute, section rendering pattern

---

### Task 1: Add `merch` and `midi` commands to registry + style merch pill differently

**Files:**
- Modify: `src/components/terminal/TerminalPrompt.tsx`

- [ ] **Step 1: Add commands to COMMANDS array**

In `src/components/terminal/TerminalPrompt.tsx`, replace the COMMANDS array:

```tsx
export const COMMANDS = [
  { script: "vercury", label: "Emergency transmission", loading: "Decrypting emergency broadcast..." },
  { script: "transmissions", label: "View the transmission log", loading: "Loading transmission log..." },
  { script: "crew", label: "Load crew manifest", loading: "Loading crew manifest..." },
  { script: "operator", label: "Access operator file", loading: "Loading operator file..." },
  { script: "lost-tapes", label: "Enter Lost Tapes", loading: "Loading lost tapes..." },
  { script: "collaborators", label: "Signal partners", loading: "Loading signal partners..." },
  { script: "midi", label: "Play MIDI keyboard", loading: "Initializing synthesizer..." },
  { script: "merch", label: "Restricted area", loading: "" },
] as const;
```

- [ ] **Step 2: Style the merch pill with error border**

In the same file, find the command pills render loop (the `COMMANDS.map` inside the `showDirectory` block). Update the button className to conditionally use error border for the merch command:

```tsx
<button
  key={cmd.script}
  type="button"
  onClick={() => typeAndExecute(cmd.script)}
  className={cn(
    "font-mono text-sm px-3 py-1.5 border transition-colors cursor-pointer",
    cmd.script === "merch"
      ? "border-error/40 text-error hover:border-error hover:text-error"
      : "border-border text-text-secondary hover:border-accent hover:text-accent",
    activeSection === cmd.script && "border-accent text-accent"
  )}
>
  npm run {cmd.script}
</button>
```

- [ ] **Step 3: Build and verify**

Run: `npx next build`
Expected: Compiles successfully. The new commands appear in the type but don't render sections yet.

- [ ] **Step 4: Commit**

```bash
git add src/components/terminal/TerminalPrompt.tsx
git commit -m "feat: add merch and midi to terminal command registry"
```

---

### Task 2: Password gate in DarkTerminal for `npm run merch`

**Files:**
- Modify: `src/components/terminal/DarkTerminal.tsx`

- [ ] **Step 1: Add password mode state and router import**

At the top of `DarkTerminal.tsx`, add the router import:

```tsx
import { useRouter } from "next/navigation";
```

Inside the component function, add state and router:

```tsx
const router = useRouter();
const [passwordMode, setPasswordMode] = useState(false);
const [passwordInput, setPasswordInput] = useState("");
const [passwordError, setPasswordError] = useState(false);
const [accessGranted, setAccessGranted] = useState(false);
const passwordRef = useRef<HTMLInputElement>(null);
```

Add `useRef` to the React import at the top:

```tsx
import { useState, useCallback, useRef } from "react";
```

- [ ] **Step 2: Intercept merch command in handleExecute**

Replace the `handleExecute` callback:

```tsx
const handleExecute = useCallback((script: CommandScript | null) => {
  if (script === null) {
    setActiveSection(null);
    setLoadingMsg(null);
    setPasswordMode(false);
    setPasswordInput("");
    setPasswordError(false);
    setAccessGranted(false);
    return;
  }

  // Merch command triggers password prompt instead of loading a section
  if (script === "merch") {
    setActiveSection(null);
    setLoadingMsg(null);
    setPasswordMode(true);
    setPasswordInput("");
    setPasswordError(false);
    setAccessGranted(false);
    setTimeout(() => passwordRef.current?.focus(), 100);
    return;
  }

  const cmd = COMMANDS.find((c) => c.script === script);
  if (!cmd) return;

  setPasswordMode(false);
  setLoadingMsg(cmd.loading);
  setActiveSection(null);

  setTimeout(() => {
    setLoadingMsg(null);
    setActiveSection(script);
  }, 400);
}, []);
```

- [ ] **Step 3: Add password submit handler**

Add after `handleExecute`:

```tsx
const handlePasswordSubmit = useCallback(() => {
  if (passwordInput === "unemployment") {
    setPasswordError(false);
    setAccessGranted(true);
    sessionStorage.setItem("vceezy-merch-access", "true");
    setTimeout(() => {
      router.push("/merch");
    }, 800);
  } else {
    setPasswordError(true);
    setPasswordInput("");
  }
}, [passwordInput, router]);
```

- [ ] **Step 4: Render password prompt UI**

Add this JSX after the loading message block and before the `<AnimatePresence>`:

```tsx
{/* Password prompt for merch */}
{passwordMode && !accessGranted && (
  <div className="font-mono text-sm mt-4 space-y-2">
    <div className="text-text-muted">&gt; Restricted area. Enter access code:</div>
    <div className="flex items-center gap-2">
      <span className="text-accent">&gt;</span>
      <input
        ref={passwordRef}
        type="password"
        value={passwordInput}
        onChange={(e) => {
          setPasswordInput(e.target.value);
          setPasswordError(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            handlePasswordSubmit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            setPasswordMode(false);
            setPasswordInput("");
          }
        }}
        className="bg-transparent text-accent outline-none font-mono text-sm caret-accent flex-1"
        style={{ WebkitTextSecurity: "disc" }}
        autoComplete="off"
        aria-label="Access code"
      />
    </div>
    {passwordError && (
      <div className="text-error">&gt; access denied. invalid credentials.</div>
    )}
  </div>
)}

{/* Access granted message */}
{accessGranted && (
  <div className="font-mono text-sm text-accent mt-4">
    &gt; Access granted. Loading merch store...
  </div>
)}
```

- [ ] **Step 5: Update showDirectory to account for password mode**

Update the `showDirectory` variable:

```tsx
const showDirectory = activeSection === null && loadingMsg === null && !passwordMode && !accessGranted;
```

- [ ] **Step 6: Build and verify**

Run: `npx next build`
Expected: Compiles successfully.

- [ ] **Step 7: Commit**

```bash
git add src/components/terminal/DarkTerminal.tsx
git commit -m "feat: password-gated npm run merch command in terminal"
```

---

### Task 3: MerchCard component

**Files:**
- Create: `src/components/merch/MerchCard.tsx`

- [ ] **Step 1: Create the MerchCard component**

```tsx
"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

interface MerchCardProps {
  name: string;
  price: string;
  sizes: string[] | null;
  available: boolean;
}

export default function MerchCard({ name, price, sizes, available }: MerchCardProps) {
  const [selectedSize, setSelectedSize] = useState<string | null>(
    sizes ? sizes[0] : null
  );
  const [notified, setNotified] = useState(false);

  const handleNotify = () => {
    setNotified(true);
    setTimeout(() => setNotified(false), 2000);
  };

  return (
    <div className="border border-border border-t-accent/30 p-5">
      {/* Product image placeholder */}
      <div className="aspect-square bg-surface border border-border flex items-center justify-center mb-4">
        <span className="font-mono text-xs text-text-muted uppercase tracking-[2px] text-center px-4">
          {name}
        </span>
      </div>

      {/* Product name */}
      <h3 className="font-mono text-sm text-accent uppercase tracking-[2px] mb-1">
        {name}
      </h3>

      {/* Price */}
      <p className="font-mono text-sm text-text-secondary mb-4">{price}</p>

      {/* Size selector */}
      {sizes && (
        <div className="flex gap-2 mb-4">
          {sizes.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setSelectedSize(size)}
              className={cn(
                "font-mono text-xs px-2.5 py-1 border cursor-pointer transition-colors",
                selectedSize === size
                  ? "border-accent text-accent"
                  : "border-border text-text-muted hover:border-accent/50 hover:text-text-secondary"
              )}
            >
              {size}
            </button>
          ))}
        </div>
      )}

      {/* Action button */}
      {available ? (
        <button
          type="button"
          onClick={handleNotify}
          disabled={notified}
          className="w-full font-mono text-sm py-2 border border-accent/40 text-accent hover:border-accent transition-colors cursor-pointer"
        >
          {notified ? "> notification registered." : "NOTIFY ME"}
        </button>
      ) : (
        <div className="w-full font-mono text-sm py-2 border border-border text-text-muted text-center">
          COMING SOON
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Build and verify**

Run: `npx next build`
Expected: Compiles successfully.

- [ ] **Step 3: Commit**

```bash
mkdir -p src/components/merch
git add src/components/merch/MerchCard.tsx
git commit -m "feat: add MerchCard terminal-styled product card component"
```

---

### Task 4: Merch store page with access gate

**Files:**
- Create: `src/app/(app)/merch/page.tsx`

- [ ] **Step 1: Create the merch page**

```tsx
"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import MerchCard from "@/components/merch/MerchCard";

const MERCH_ITEMS = [
  { name: "VCEEZY TEE", price: "$45", sizes: ["S", "M", "L", "XL"], available: true },
  { name: "VCEEZY HOODIE", price: "$85", sizes: ["S", "M", "L", "XL"], available: true },
  { name: "VERCURY POSTER", price: "$25", sizes: null, available: true },
  { name: "LOST TAPES VINYL", price: "$35", sizes: null, available: false },
  { name: "VCEEZY CAP", price: "$30", sizes: ["ONE SIZE"], available: true },
  { name: "FREQUENCY STICKER PACK", price: "$12", sizes: null, available: true },
];

export default function MerchPage() {
  const [hasAccess, setHasAccess] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [granted, setGranted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem("vceezy-merch-access") === "true") {
      setHasAccess(true);
    } else {
      inputRef.current?.focus();
    }
  }, []);

  const handleSubmit = () => {
    if (password === "unemployment") {
      setError(false);
      setGranted(true);
      sessionStorage.setItem("vceezy-merch-access", "true");
      setTimeout(() => setHasAccess(true), 800);
    } else {
      setError(true);
      setPassword("");
    }
  };

  // Access gate
  if (!hasAccess) {
    return (
      <div className="min-h-dvh flex flex-col justify-center max-w-3xl mx-auto px-6 sm:px-8">
        <div className="font-mono text-sm space-y-2">
          <div className="text-text-muted">&gt; MERCH STORE // RESTRICTED ACCESS</div>
          <div className="text-text-muted">&gt; Enter access code:</div>
          {!granted && (
            <div className="flex items-center gap-2">
              <span className="text-accent">&gt;</span>
              <input
                ref={inputRef}
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                className="bg-transparent text-accent outline-none font-mono text-sm caret-accent flex-1"
                style={{ WebkitTextSecurity: "disc" }}
                autoComplete="off"
                aria-label="Access code"
              />
            </div>
          )}
          {error && (
            <div className="text-error">&gt; access denied. invalid credentials.</div>
          )}
          {granted && (
            <div className="text-accent">&gt; Access granted. Loading merch store...</div>
          )}
          <div className="pt-4">
            <Link href="/" className="font-mono text-sm text-text-muted hover:text-accent transition-colors">
              ← back to vercury
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Merch store
  return (
    <div className="min-h-dvh pt-28 pb-16 px-6 sm:px-8 max-w-3xl mx-auto">
      <Link href="/" className="font-mono text-sm text-text-muted hover:text-accent transition-colors mb-8 inline-block">
        ← back to vercury
      </Link>

      <h1 className="font-display text-[clamp(16px,4vw,28px)] text-accent tracking-[6px] mb-2">
        VCEEZY MERCH
      </h1>
      <p className="font-mono text-sm text-text-muted tracking-[2px] uppercase mb-10">
        // restricted access
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {MERCH_ITEMS.map((item) => (
          <MerchCard
            key={item.name}
            name={item.name}
            price={item.price}
            sizes={item.sizes}
            available={item.available}
          />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Build and verify**

Run: `npx next build`
Expected: Compiles successfully. New route `/merch` appears in build output.

- [ ] **Step 3: Commit**

```bash
git add src/app/\(app\)/merch/page.tsx
git commit -m "feat: add password-gated merch store page at /merch"
```

---

### Task 5: MidiKeyboard component

**Files:**
- Create: `src/components/terminal/MidiKeyboard.tsx`

- [ ] **Step 1: Create the MidiKeyboard component**

```tsx
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { cn } from "@/lib/cn";

const NOTES = [
  { note: "C4",  freq: 261.63, type: "white", key: "a" },
  { note: "C#4", freq: 277.18, type: "black", key: "w" },
  { note: "D4",  freq: 293.66, type: "white", key: "s" },
  { note: "D#4", freq: 311.13, type: "black", key: "e" },
  { note: "E4",  freq: 329.63, type: "white", key: "d" },
  { note: "F4",  freq: 349.23, type: "white", key: "f" },
  { note: "F#4", freq: 369.99, type: "black", key: "t" },
  { note: "G4",  freq: 392.00, type: "white", key: "g" },
  { note: "G#4", freq: 415.30, type: "black", key: "y" },
  { note: "A4",  freq: 440.00, type: "white", key: "h" },
  { note: "A#4", freq: 466.16, type: "black", key: "u" },
  { note: "B4",  freq: 493.88, type: "white", key: "j" },
  { note: "C5",  freq: 523.25, type: "white", key: "k" },
] as const;

const WHITE_NOTES = NOTES.filter((n) => n.type === "white");
const BLACK_NOTES = NOTES.filter((n) => n.type === "black");

// Black key positions relative to white keys (index of the white key to the LEFT)
const BLACK_KEY_POSITIONS = [0, 1, 3, 4, 5];

export default function MidiKeyboard() {
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeOscillators = useRef<Map<string, { osc: OscillatorNode; gain: GainNode }>>(new Map());

  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    return audioCtxRef.current;
  }, []);

  const playNote = useCallback((note: typeof NOTES[number]) => {
    const ctx = getAudioContext();
    if (activeOscillators.current.has(note.note)) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(note.freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    activeOscillators.current.set(note.note, { osc, gain });
    setActiveNotes((prev) => new Set(prev).add(note.note));
  }, [getAudioContext]);

  const stopNote = useCallback((note: typeof NOTES[number]) => {
    const entry = activeOscillators.current.get(note.note);
    if (!entry) return;

    const ctx = getAudioContext();
    entry.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    setTimeout(() => {
      entry.osc.stop();
      entry.osc.disconnect();
      entry.gain.disconnect();
      activeOscillators.current.delete(note.note);
    }, 150);

    setActiveNotes((prev) => {
      const next = new Set(prev);
      next.delete(note.note);
      return next;
    });
  }, [getAudioContext]);

  // Keyboard event listeners
  useEffect(() => {
    const keyMap = new Map(NOTES.map((n) => [n.key, n]));
    const heldKeys = new Set<string>();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const note = keyMap.get(e.key.toLowerCase());
      if (note && !heldKeys.has(e.key.toLowerCase())) {
        heldKeys.add(e.key.toLowerCase());
        playNote(note);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const note = keyMap.get(e.key.toLowerCase());
      if (note) {
        heldKeys.delete(e.key.toLowerCase());
        stopNote(note);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [playNote, stopNote]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      activeOscillators.current.forEach(({ osc, gain }) => {
        osc.stop();
        osc.disconnect();
        gain.disconnect();
      });
      activeOscillators.current.clear();
    };
  }, []);

  const whiteKeyWidth = 100 / WHITE_NOTES.length;

  return (
    <div>
      {/* Branding */}
      <div className="font-display text-xs text-accent tracking-[3px] mb-4">
        VCEEZY MIDI
      </div>

      {/* Keyboard */}
      <div className="relative max-w-lg" style={{ height: "160px" }}>
        {/* White keys */}
        {WHITE_NOTES.map((note, i) => (
          <button
            key={note.note}
            type="button"
            onMouseDown={() => playNote(note)}
            onMouseUp={() => stopNote(note)}
            onMouseLeave={() => stopNote(note)}
            aria-label={`Play ${note.note}`}
            className={cn(
              "absolute top-0 border border-border cursor-pointer transition-colors duration-75",
              activeNotes.has(note.note)
                ? "bg-accent"
                : "bg-surface hover:bg-accent/10"
            )}
            style={{
              left: `${i * whiteKeyWidth}%`,
              width: `${whiteKeyWidth}%`,
              height: "100%",
            }}
          >
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 font-mono text-[10px] text-text-muted uppercase">
              {note.key}
            </span>
          </button>
        ))}

        {/* Black keys */}
        {BLACK_NOTES.map((note, i) => {
          const pos = BLACK_KEY_POSITIONS[i];
          const leftPercent = (pos + 1) * whiteKeyWidth - whiteKeyWidth * 0.3;
          return (
            <button
              key={note.note}
              type="button"
              onMouseDown={() => playNote(note)}
              onMouseUp={() => stopNote(note)}
              onMouseLeave={() => stopNote(note)}
              aria-label={`Play ${note.note}`}
              className={cn(
                "absolute top-0 border border-bg cursor-pointer transition-colors duration-75 z-10",
                activeNotes.has(note.note)
                  ? "bg-surface"
                  : "bg-accent hover:bg-accent/80"
              )}
              style={{
                left: `${leftPercent}%`,
                width: `${whiteKeyWidth * 0.6}%`,
                height: "60%",
              }}
            >
              <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 font-mono text-[9px] text-bg uppercase">
                {note.key}
              </span>
            </button>
          );
        })}
      </div>

      {/* Help text */}
      <p className="font-mono text-xs text-text-muted mt-4">
        use keyboard keys A-K to play
      </p>
    </div>
  );
}
```

- [ ] **Step 2: Build and verify**

Run: `npx next build`
Expected: Compiles successfully.

- [ ] **Step 3: Commit**

```bash
git add src/components/terminal/MidiKeyboard.tsx
git commit -m "feat: add interactive MidiKeyboard with Web Audio API"
```

---

### Task 6: Wire midi section into DarkTerminal

**Files:**
- Modify: `src/components/terminal/DarkTerminal.tsx`

- [ ] **Step 1: Import MidiKeyboard**

Add import at the top of `DarkTerminal.tsx`:

```tsx
import MidiKeyboard from "@/components/terminal/MidiKeyboard";
```

- [ ] **Step 2: Add midi section to AnimatePresence**

Inside the `<AnimatePresence mode="wait">` block, after the `collaborators` section and before the closing `</AnimatePresence>`, add:

```tsx
{activeSection === "midi" && (
  <motion.div key="midi" {...sectionAnim}>
    {backButton}
    <MidiKeyboard />
  </motion.div>
)}
```

- [ ] **Step 3: Build and verify**

Run: `npx next build`
Expected: Compiles successfully.

- [ ] **Step 4: Test in browser**

Run: `npm run dev -- -p 4000`, open http://localhost:4000, toggle to dark mode.

Verify:
1. `npm run midi` pill appears in directory listing
2. Clicking it loads the MIDI keyboard with typewriter animation
3. Clicking piano keys plays sound
4. Keyboard keys A-K play corresponding notes
5. Back button returns to directory
6. `npm run merch` pill appears with red border
7. Clicking it shows password prompt
8. Typing "unemployment" + Enter shows "Access granted" then navigates to /merch
9. Wrong password shows error, allows retry
10. /merch page shows product grid
11. Visiting /merch directly shows access gate
12. After entering password on /merch, refreshing the page keeps access (sessionStorage)

- [ ] **Step 5: Commit and push**

```bash
git add src/components/terminal/DarkTerminal.tsx
git commit -m "feat: wire MidiKeyboard into terminal as npm run midi command"
git push origin litterthanlit/modern-site-restructure
git push origin litterthanlit/modern-site-restructure:main
```
