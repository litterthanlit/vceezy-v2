# Dark Mode Terminal (Vercury) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the dark mode homepage into an interactive terminal called "Vercury" where users navigate sections via `npm run <script>` commands, with a cinematic boot sequence and ambient frequency bar visualizer.

**Architecture:** Four new components in `src/components/terminal/`: FrequencyBars (CSS-only visualizer), TerminalBoot (phased boot sequence), TerminalPrompt (input + command pills + autocomplete), and DarkTerminal (orchestrator). The existing DarkHomePage in page.tsx is refactored to render DarkTerminal, which conditionally shows sections based on the active command. All existing section content (TransmissionSections, CrewCards, etc.) is preserved verbatim — just wrapped in the terminal navigation system.

**Tech Stack:** React 19, Next.js 16, Framer Motion, Tailwind CSS 4, TypeScript

**Spec:** `docs/superpowers/specs/2026-03-27-dark-mode-terminal-design.md`

**Key files to read before starting:**
- `CLAUDE.md` — animation standard (spring 100/30, fadeUp + blur, stagger i*0.08)
- `AGENTS.md` — Next.js 16 breaking changes, check `node_modules/next/dist/docs/`
- `src/app/globals.css` — dark mode tokens, CRT background, ambient glow
- `src/app/(app)/page.tsx` — existing DarkHomePage (lines 1068-1337), LightHomePage, GlitchText component

---

### Task 1: FrequencyBars component

**Files:**
- Create: `src/components/terminal/FrequencyBars.tsx`

This is the ambient sound visualizer fixed to the bottom of the viewport. Pure CSS animation, no dependencies on other terminal components.

- [ ] **Step 1: Create the FrequencyBars component**

```tsx
"use client";

import { useReducedMotion } from "framer-motion";

const BAR_COUNT = 48;

// Pre-generate deterministic bar configs to avoid hydration mismatch
const BARS = Array.from({ length: BAR_COUNT }, (_, i) => ({
  height: 20 + ((i * 7 + 13) % 41),           // 20-60px, deterministic
  duration: 0.8 + ((i * 11 + 3) % 17) / 10,   // 0.8-2.5s
  delay: ((i * 5 + 7) % BAR_COUNT) / BAR_COUNT * 2, // 0-2s staggered
}));

export default function FrequencyBars() {
  const reducedMotion = useReducedMotion();

  return (
    <>
      <style>{`
        @keyframes freq-pulse {
          0%, 100% { transform: scaleY(0.15); }
          50% { transform: scaleY(1); }
        }
      `}</style>
      <div
        className="fixed bottom-0 left-0 right-0 h-[60px] flex items-end justify-around px-2 pointer-events-none"
        style={{ zIndex: -1 }}
        aria-hidden="true"
      >
        {BARS.map((bar, i) => (
          <div
            key={i}
            className="w-[2px] bg-accent origin-bottom"
            style={{
              height: `${bar.height}px`,
              opacity: 0.15,
              transform: reducedMotion ? `scaleY(${bar.height / 60})` : undefined,
              animation: reducedMotion
                ? undefined
                : `freq-pulse ${bar.duration}s ease-in-out ${bar.delay}s infinite alternate`,
            }}
          />
        ))}
      </div>
    </>
  );
}
```

- [ ] **Step 2: Verify it renders**

Temporarily import into `DarkHomePage` in `src/app/(app)/page.tsx` to test:

Add import at top of file:
```tsx
import FrequencyBars from "@/components/terminal/FrequencyBars";
```

Add `<FrequencyBars />` right after `<DataGutter />` inside `DarkHomePage`.

Run: `npm run dev -- -p 4000`, open http://localhost:4000, toggle to dark mode. Confirm green bars pulse at the bottom of the viewport.

- [ ] **Step 3: Remove temporary import, commit**

Remove the test import and usage from page.tsx (it will be added properly in Task 4).

```bash
git add src/components/terminal/FrequencyBars.tsx
git commit -m "feat: add FrequencyBars ambient visualizer component"
```

---

### Task 2: TerminalBoot component

**Files:**
- Create: `src/components/terminal/TerminalBoot.tsx`

The cinematic boot sequence that plays when dark mode homepage loads. Phased state machine — each line appears after a delay.

- [ ] **Step 1: Create the TerminalBoot component**

```tsx
"use client";

import { useState, useEffect, useRef } from "react";

const BOOT_LINES = [
  { text: "vceezy v2.0.0", delay: 0 },
  { text: "connecting to hedera_mainnet...", delay: 400 },
  { text: "████████████████████████ 100%", delay: 1000, type: "progress" as const },
  { text: "signal locked // frequency: 85FF89", delay: 1400 },
  { text: "decrypting vercury... ready", delay: 2000, type: "glitch" as const },
  { text: "vercury loaded. 8 transmissions found.", delay: 2800 },
] as const;

interface TerminalBootProps {
  onComplete: () => void;
}

export default function TerminalBoot({ onComplete }: TerminalBootProps) {
  const [visibleLines, setVisibleLines] = useState(0);
  const [glitchText, setGlitchText] = useState("▓▒░█▓▒░█▓▒░▓▒░█▓▒░");
  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    const timers: ReturnType<typeof setTimeout>[] = [];

    // Schedule each line to appear
    BOOT_LINES.forEach((line, i) => {
      timers.push(
        setTimeout(() => setVisibleLines(i + 1), line.delay)
      );
    });

    // Glitch text scramble for the "decrypting" line
    const glitchPool = "▓▒░█▓▒░█▓▒░▓▒░█▓▒░";
    let glitchInterval: ReturnType<typeof setInterval>;
    timers.push(
      setTimeout(() => {
        let count = 0;
        glitchInterval = setInterval(() => {
          count++;
          if (count > 8) {
            clearInterval(glitchInterval);
            setGlitchText("ready");
            return;
          }
          setGlitchText(
            Array.from({ length: 20 }, () =>
              glitchPool[Math.floor(Math.random() * glitchPool.length)]
            ).join("")
          );
        }, 80);
      }, 2000)
    );

    // Boot complete — trigger onComplete after last line + pause
    timers.push(setTimeout(onComplete, 3500));

    return () => {
      timers.forEach(clearTimeout);
      if (glitchInterval!) clearInterval(glitchInterval);
    };
  }, [onComplete]);

  return (
    <div className="font-body text-sm text-text-secondary space-y-1 mb-6">
      {BOOT_LINES.slice(0, visibleLines).map((line, i) => (
        <div key={i} className="font-mono">
          {line.type === "glitch" ? (
            <span>
              decrypting vercury... <span className="text-accent">{glitchText}</span>
            </span>
          ) : line.type === "progress" ? (
            <span className="text-accent">{line.text}</span>
          ) : (
            <span>{line.text}</span>
          )}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/terminal/TerminalBoot.tsx
git commit -m "feat: add TerminalBoot cinematic boot sequence component"
```

---

### Task 3: TerminalPrompt component

**Files:**
- Create: `src/components/terminal/TerminalPrompt.tsx`

The fixed prompt bar with input field, command parsing, autocomplete, typewriter animation, and command pills.

- [ ] **Step 1: Create the command registry**

This is shared between TerminalPrompt and DarkTerminal:

```tsx
// At the top of TerminalPrompt.tsx (will also be imported by DarkTerminal)
export const COMMANDS = [
  { script: "transmissions", label: "View the transmission log", loading: "Loading transmission log..." },
  { script: "crew", label: "Load crew manifest", loading: "Loading crew manifest..." },
  { script: "operator", label: "Access operator file", loading: "Loading operator file..." },
  { script: "lost-tapes", label: "Enter Lost Tapes", loading: "Loading lost tapes..." },
  { script: "collaborators", label: "Signal partners", loading: "Loading signal partners..." },
] as const;

export type CommandScript = typeof COMMANDS[number]["script"];
```

- [ ] **Step 2: Create the TerminalPrompt component**

```tsx
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/cn";

export const COMMANDS = [
  { script: "transmissions", label: "View the transmission log", loading: "Loading transmission log..." },
  { script: "crew", label: "Load crew manifest", loading: "Loading crew manifest..." },
  { script: "operator", label: "Access operator file", loading: "Loading operator file..." },
  { script: "lost-tapes", label: "Enter Lost Tapes", loading: "Loading lost tapes..." },
  { script: "collaborators", label: "Signal partners", loading: "Loading signal partners..." },
] as const;

export type CommandScript = typeof COMMANDS[number]["script"];

interface TerminalPromptProps {
  activeSection: CommandScript | null;
  onExecute: (script: CommandScript | null) => void;
  showDirectory: boolean;
}

export default function TerminalPrompt({
  activeSection,
  onExecute,
  showDirectory,
}: TerminalPromptProps) {
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Autocomplete match
  const autocompleteMatch = input.startsWith("npm run ")
    ? COMMANDS.find((c) => c.script.startsWith(input.slice(8)) && input.slice(8).length > 0)
    : null;

  // Typewriter animation — types command into input then executes
  const typeAndExecute = useCallback(
    (script: CommandScript) => {
      if (isTyping) return;
      setIsTyping(true);
      setError(null);

      const fullCommand = `npm run ${script}`;
      let charIndex = 0;
      setInput("");

      const interval = setInterval(() => {
        charIndex++;
        setInput(fullCommand.slice(0, charIndex));

        if (charIndex >= fullCommand.length) {
          clearInterval(interval);
          // Brief pause, then execute
          setTimeout(() => {
            onExecute(script);
            setIsTyping(false);
          }, 300);
        }
      }, 40);
    },
    [isTyping, onExecute]
  );

  // Handle keyboard submit
  const handleSubmit = useCallback(() => {
    if (isTyping) return;
    const trimmed = input.trim();
    setError(null);

    // "npm run" with no args — show directory
    if (trimmed === "npm run" || trimmed === "") {
      onExecute(null);
      setInput("");
      return;
    }

    // Parse "npm run <script>"
    if (trimmed.startsWith("npm run ")) {
      const script = trimmed.slice(8).trim();
      const match = COMMANDS.find((c) => c.script === script);
      if (match) {
        onExecute(match.script);
        return;
      }
    }

    // Autocomplete on Tab handled separately; unknown command
    const scriptAttempt = trimmed.startsWith("npm run ") ? trimmed.slice(8).trim() : trimmed;
    setError(`error: script "${scriptAttempt}" not found. run "npm run" for available scripts.`);
  }, [input, isTyping, onExecute]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === "Tab") {
        e.preventDefault();
        if (autocompleteMatch) {
          setInput(`npm run ${autocompleteMatch.script}`);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        onExecute(null);
        setInput("");
      }
    },
    [handleSubmit, autocompleteMatch, onExecute]
  );

  return (
    <div className="mb-6">
      {/* Prompt input line */}
      <div
        className="flex items-center gap-2 font-mono text-sm cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        <span className="text-accent shrink-0">vceezy@vercury:~$</span>
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError(null);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-accent outline-none font-mono text-sm caret-accent"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            disabled={isTyping}
            aria-label="Terminal input"
          />
          {/* Autocomplete ghost text */}
          {autocompleteMatch && !isTyping && (
            <span className="absolute left-0 top-0 font-mono text-sm text-accent/20 pointer-events-none">
              {input}
              <span>{autocompleteMatch.script.slice(input.slice(8).length)}</span>
            </span>
          )}
        </div>
        {/* Blinking cursor when empty and not typing */}
        {!input && !isTyping && (
          <span className="text-accent blink">_</span>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="font-mono text-sm text-error mt-1">{error}</div>
      )}

      {/* Directory listing / command pills */}
      {showDirectory && !isTyping && (
        <div className="mt-4">
          <div className="font-mono text-sm text-text-muted mb-3">
            Scripts available:
          </div>
          <div className="flex flex-wrap gap-2">
            {COMMANDS.map((cmd) => (
              <button
                key={cmd.script}
                type="button"
                onClick={() => typeAndExecute(cmd.script)}
                className={cn(
                  "font-mono text-sm px-3 py-1.5 border transition-colors cursor-pointer",
                  "border-border text-text-secondary hover:border-accent hover:text-accent",
                  activeSection === cmd.script && "border-accent text-accent"
                )}
              >
                npm run {cmd.script}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/terminal/TerminalPrompt.tsx
git commit -m "feat: add TerminalPrompt with input, autocomplete, typewriter, command pills"
```

---

### Task 4: DarkTerminal orchestrator + refactor DarkHomePage

**Files:**
- Create: `src/components/terminal/DarkTerminal.tsx`
- Modify: `src/app/(app)/page.tsx` — refactor DarkHomePage to use DarkTerminal

This is the main orchestrator that ties boot sequence, prompt, sections, and frequency bars together. The existing section content from DarkHomePage is moved into this component.

- [ ] **Step 1: Create DarkTerminal component**

Read `src/app/(app)/page.tsx` lines 1068-1337 (the full DarkHomePage function) to copy the existing section JSX verbatim. The DarkTerminal component wraps all of it with the terminal navigation system.

```tsx
"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import TerminalBoot from "@/components/terminal/TerminalBoot";
import TerminalPrompt, { COMMANDS, type CommandScript } from "@/components/terminal/TerminalPrompt";
import FrequencyBars from "@/components/terminal/FrequencyBars";
import TransmissionSection from "@/components/archive/TransmissionSection";
import StatChip from "@/components/archive/StatChip";
import NoiseSeparator from "@/components/archive/NoiseSeparator";
import StemFlow from "@/components/archive/StemFlow";
import CrewCard from "@/components/archive/CrewCard";
import DataGutter from "@/components/archive/DataGutter";
import TerminalButton from "@/components/ui/TerminalButton";

const sectionAnim = {
  initial: { opacity: 0, y: 20, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0 },
  transition: { type: "spring" as const, stiffness: 100, damping: 30 },
};

export default function DarkTerminal() {
  const [phase, setPhase] = useState<"boot" | "ready">("boot");
  const [activeSection, setActiveSection] = useState<CommandScript | null>(null);
  const [loadingMsg, setLoadingMsg] = useState<string | null>(null);

  const handleBootComplete = useCallback(() => {
    setPhase("ready");
  }, []);

  const handleExecute = useCallback((script: CommandScript | null) => {
    if (script === null) {
      // Return to directory listing
      setActiveSection(null);
      setLoadingMsg(null);
      return;
    }

    const cmd = COMMANDS.find((c) => c.script === script);
    if (!cmd) return;

    // Show loading message briefly, then switch section
    setLoadingMsg(cmd.loading);
    setActiveSection(null);

    setTimeout(() => {
      setLoadingMsg(null);
      setActiveSection(script);
    }, 400);
  }, []);

  const showDirectory = activeSection === null && loadingMsg === null;

  return (
    <>
      <DataGutter />
      <FrequencyBars />

      <div className="max-w-3xl mx-auto px-6 sm:px-8 pt-20 pb-16">
        {/* Boot sequence */}
        {phase === "boot" && (
          <TerminalBoot onComplete={handleBootComplete} />
        )}

        {/* Terminal prompt — visible after boot */}
        {phase === "ready" && (
          <TerminalPrompt
            activeSection={activeSection}
            onExecute={handleExecute}
            showDirectory={showDirectory}
          />
        )}

        {/* Loading message */}
        {loadingMsg && (
          <div className="font-mono text-sm text-text-muted mt-4">
            &gt; {loadingMsg}
          </div>
        )}

        {/* Section content — animated in/out */}
        <AnimatePresence mode="wait">
          {activeSection === "transmissions" && (
            <motion.div key="transmissions" {...sectionAnim}>
              <TransmissionSection id="001" codename="genesis" date="2021.11.12" title="THE FIRST TRANSMISSION" year="2021 — V1 COLLECTION">
                <p className="text-sm text-text-secondary leading-relaxed mb-4 text-pretty">
                  Founded in 2021 as the first music NFT community on Hedera. VCEEZY pioneered new ways for artists to connect directly with fans. Released November 12, 2021, V1 was one of the first NFT collections minted on Hedera. 10 &quot;Classic&quot; designs with 10 editions each. 10 animated &quot;Ultra Rare&quot; 1/1s. &quot;The One,&quot; the ultimate fusion of every design. Sold out instantly. 25 numbered &quot;VIP Membership&quot; CDs in silver and green granted exclusive access. The &quot;YGMI&quot; airdrop followed, with only 15 ever minted.
                </p>
                <div>
                  <StatChip value="111" label="pieces" />
                  <StatChip value="10" label="ultra rares" />
                  <StatChip value="25" label="VIP CDs" />
                </div>
              </TransmissionSection>
              <NoiseSeparator />
              <TransmissionSection id="002" codename="expansion" date="2022.10.26" title="EXPANSION OF THE UNIVERSE" year="2022 — V2 COLLECTION">
                <p className="text-sm text-text-secondary leading-relaxed mb-4 text-pretty">
                  The first 500 of a 1,000-piece collection. Each 3D handcrafted NFT combined clean design with bold storytelling, expanding the VCEEZY universe. Even through an unexpected Hedera network outage, V2 sold out within minutes. V2 didn&apos;t just expand the universe. It proved the signal could not be stopped.
                </p>
                <div>
                  <StatChip value="1000" label="total pieces" />
                  <StatChip value="3D" label="handcrafted" />
                </div>
              </TransmissionSection>
              <NoiseSeparator />
              <TransmissionSection id="003" codename="liftoff" date="2023" title="THE LIFTOFF" year="2023 — LIVE FREQUENCIES">
                <p className="text-sm text-text-secondary leading-relaxed mb-4 text-pretty">
                  The first ever token-gated concert series on Hedera. Hosted in person by Vcente! in collaboration with HGraph Punks. Featured Grammy-nominated Nikki Flores and Heartbreak Alumni. Exclusive access, live music, and next generation experiences for holders only.
                </p>
                <div>
                  <StatChip value="1st" label="token-gated on hedera" />
                </div>
              </TransmissionSection>
              <NoiseSeparator />
              <TransmissionSection id="004" codename="standard" date="2024" title="HIP-920" year="2024 — SETTING THE STANDARD">
                <p className="text-sm text-text-secondary leading-relaxed text-pretty">
                  Co-authored HIP-920, the first music NFT metadata standard on Hedera. Established the framework for transparent royalties, credits, and creative ownership across the network. Hosted private Discord Q&amp;As with Nikki Flores and Heartbreak Alumni, giving collectors direct access to artists in authentic, unfiltered conversations.
                </p>
              </TransmissionSection>
              <NoiseSeparator />
              <TransmissionSection id="005" codename="lost_tapes" date="2025" title="LOST TAPES" year="2025 — DYNAMIC MUSIC">
                <p className="text-sm text-text-secondary leading-relaxed mb-4 text-pretty">
                  Music has been static for centuries. LOST TAPES changes that. Fans and collectors step inside the creative process, collaborating with Vcente! and select artists to unlock tracks that evolve in real time. Songs exist as stems waiting to be discovered. Collect, combine, and complete them to bring the full song to life.
                </p>
                <StemFlow />
                <div className="mt-4">
                  <StatChip value="∞" label="evolving" />
                  <StatChip value="5" label="stem layers" />
                </div>
              </TransmissionSection>
            </motion.div>
          )}

          {activeSection === "operator" && (
            <motion.div key="operator" {...sectionAnim}>
              <TransmissionSection id="006" codename="vcente!" date="CLASSIFIED" title="VCENTE!" year="FOUNDER // ARTIST // PRODUCER" dotColor="error">
                <div className="border border-border-active p-5 mb-4 rounded-none">
                  <div className="space-y-1">
                    {[
                      ["Status", "Multi-platinum, #1 Billboard"],
                      ["Credits", "Rihanna, and more"],
                      ["Founded", "VCEEZY, 2021"],
                      ["Standard", "HIP-920 co-author"],
                      ["Mission", "Challenge the status quo. Design the music of tomorrow."],
                    ].map(([key, val]) => (
                      <div key={key} className="flex gap-3 text-sm">
                        <span className="text-text-muted uppercase tracking-[1px] text-sm min-w-[80px] shrink-0 font-medium">{key}</span>
                        <span className="text-text-secondary">{val}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-sm text-text-secondary leading-relaxed mt-4 pt-4 border-t border-border text-pretty">
                    After years inside the traditional system, he saw where music stopped evolving — where creativity became formula and connection faded. In 2021, he founded VCEEZY, a living music universe born on Planet Vercury, where music evolves, artists own their art and fans become part of the experience. And you&apos;re invited.
                  </p>
                </div>
              </TransmissionSection>
            </motion.div>
          )}

          {activeSection === "crew" && (
            <motion.div key="crew" {...sectionAnim}>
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
            </motion.div>
          )}

          {activeSection === "lost-tapes" && (
            <motion.div key="lost-tapes" {...sectionAnim}>
              <TransmissionSection id="005" codename="lost_tapes" date="2025" title="LOST TAPES" year="2025 — DYNAMIC MUSIC">
                <p className="text-sm text-text-secondary leading-relaxed mb-4 text-pretty">
                  Music has been static for centuries. LOST TAPES changes that. Fans and collectors step inside the creative process, collaborating with Vcente! and select artists to unlock tracks that evolve in real time. Songs exist as stems waiting to be discovered. Collect, combine, and complete them to bring the full song to life.
                </p>
                <StemFlow />
                <div className="mt-4">
                  <StatChip value="∞" label="evolving" />
                  <StatChip value="5" label="stem layers" />
                </div>
              </TransmissionSection>
            </motion.div>
          )}

          {activeSection === "collaborators" && (
            <motion.div key="collaborators" {...sectionAnim}>
              <TransmissionSection id="008" codename="signal_partners" date="" title="COLLABORATORS" year="SIGNAL PARTNERS">
                <div className="space-y-1">
                  {[
                    ["Batty Hattie", "V1/V2 art collaborator"],
                    ["Ann Retro", "V2 art collaborator"],
                    ["Ethan Avila", "V2 art collaborator"],
                    ["Turtle Moon", "Launch collaborator"],
                    ["HGraph Punks", "The Liftoff & VCEEZY Punks"],
                  ].map(([name, role]) => (
                    <div key={name} className="flex gap-3 text-sm">
                      <span className="text-text-secondary font-normal">{name}</span>
                      <span className="text-text-muted">— {role}</span>
                    </div>
                  ))}
                </div>
              </TransmissionSection>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer CTA — always visible when a section is active or directory is shown */}
        {phase === "ready" && (
          <div className="text-center pt-16 pb-8 border-t border-border mt-12">
            <h2 className="font-display text-lg text-accent tracking-[6px] mb-3">
              ENTER THE UNIVERSE
            </h2>
            <p className="text-sm text-text-muted tracking-[2px] mb-6">
              experience the future of music. join the sonic journey.
            </p>
            <TerminalButton href="/player" variant="accent">
              TAP IN →
            </TerminalButton>
            <p className="text-sm text-text-muted italic mt-8 tracking-[1px]">
              the next transmission is loading. only those tuned in will hear it first.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
```

- [ ] **Step 2: Refactor DarkHomePage to use DarkTerminal**

In `src/app/(app)/page.tsx`, replace the entire `DarkHomePage` function (lines 1068-1337) with:

```tsx
function DarkHomePage() {
  return (
    <div className="hidden dark:block">
      <DarkTerminal />
    </div>
  );
}
```

Add the import at the top of the file (with the other imports):

```tsx
import DarkTerminal from "@/components/terminal/DarkTerminal";
```

Remove these imports from page.tsx since they are now only used inside DarkTerminal (check each — only remove if no longer used in LightHomePage):
- `TransmissionSection` — check if LightHomePage uses it. It does NOT (light mode uses inline JSX). Remove import.
- `StatChip` — same, not used in LightHomePage. Remove import.
- `NoiseSeparator` — not used in LightHomePage. Remove import.
- `DataGutter` — not used in LightHomePage. Remove import.
- `StemFlow` — not used in LightHomePage. Remove import.
- `CrewCard` — not used in LightHomePage. Remove import.
- `TerminalButton` — not used in LightHomePage. Remove import.

Keep `Link` (used in LightHomePage) and all other imports.

- [ ] **Step 3: Verify build**

Run: `npx next build`
Expected: Compiles successfully with no TypeScript errors.

- [ ] **Step 4: Test in browser**

Run: `npm run dev -- -p 4000`, open http://localhost:4000, toggle to dark mode.

Verify:
1. Boot sequence plays (lines appear one at a time, glitch text scrambles)
2. After boot, directory listing shows with command pills
3. Clicking `npm run crew` types the command and loads the crew section
4. Clicking another command switches sections with fade animation
5. Typing `npm run` in the input returns to directory listing
6. Frequency bars pulse at the bottom
7. Light mode still works perfectly (toggle back and verify)
8. Footer CTA visible below sections

- [ ] **Step 5: Commit**

```bash
git add src/components/terminal/DarkTerminal.tsx src/app/\(app\)/page.tsx
git commit -m "feat: interactive Vercury terminal for dark mode homepage

Boot sequence, npm run commands, section morphing, frequency bars.
Replaces static DarkHomePage with navigable terminal interface."
```

---

### Task 5: Polish and edge cases

**Files:**
- Modify: `src/components/terminal/TerminalPrompt.tsx`
- Modify: `src/components/terminal/DarkTerminal.tsx`

Handle edge cases and polish the experience.

- [ ] **Step 1: Add "npm run" auto-type during boot**

In `TerminalBoot.tsx`, add the final boot line that shows the directory listing command. After "vercury loaded", the boot should type `vceezy@vercury:~$ npm run` and show the scripts listing. This is currently handled by the transition to TerminalPrompt, but the boot output should include the prompt text to make the transition seamless.

Add two more boot lines to `BOOT_LINES`:

```tsx
  { text: "", delay: 3200 },  // blank line
  { text: "vceezy@vercury:~$ npm run", delay: 3200, type: "prompt" as const },
```

And render the prompt line differently:

```tsx
) : line.type === "prompt" ? (
  <span className="text-accent">{line.text}</span>
```

- [ ] **Step 2: Ensure mobile works**

In `TerminalPrompt.tsx`, make the command pills wrap nicely on mobile. They already use `flex-wrap gap-2` which handles this. Verify on a narrow viewport (375px).

The input should not overflow — it uses `flex-1` with `w-full` which is correct.

- [ ] **Step 3: Build and verify**

Run: `npx next build`
Expected: Compiles successfully.

- [ ] **Step 4: Commit and push**

```bash
git add -A src/components/terminal/
git commit -m "feat: polish Vercury terminal — boot prompt line, mobile layout"
git push origin litterthanlit/modern-site-restructure
```
