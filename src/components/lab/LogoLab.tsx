"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import VceezyLogo from "@/components/layout/VceezyLogo";
import type { MorphName } from "@/components/icons/logo-morph-data";
import { cn } from "@/lib/cn";

interface Shape {
  id: MorphName;
  label: string;
  note: string;
}

const SOUNDS: Shape[] = [
  { id: "kick", label: "Kick", note: "Attack and decay. One 808 hit in time: the pitch falls, so each wave is wider and lower than the last." },
  { id: "sidechain", label: "Sidechain", note: "Pressure. Every kick presses into a held chord; the layers crowd, thin and swell back. The eighth beat never lands." },
  { id: "detune", label: "Detune", note: "Interference. Two tones drift apart and their bands sweep from one to the other, then lock still when they agree." },
  { id: "hall", label: "Hall", note: "Space. A hit lights each wall on its way to the back of the room and returns weaker, until only thin lines are left." },
  { id: "scratch", label: "Scratch", note: "Displacement. Each slice is where the hand was a moment before; when the hand stops, the disc is whole." },
  { id: "reverse", label: "Reverse", note: "Silence. A swell that opens faster and faster, is cut dead at its loudest, and leaves the page empty." },
];

const INSTRUMENTS: Shape[] = [
  { id: "waveform", label: "Waveform", note: "Flattens to a line, then plays the beat like Siri's wave: lobes swell, split, slide and cross." },
  { id: "bass", label: "Bass", note: "The rings collapse into a drop that bursts into a line of beads; every kick pumps it out to the logo's outer crescents." },
  { id: "808", label: "808", note: "The Siri wave in ink: filled waves swell on every hit, slide apart and cross, deepening where they overlap." },
  { id: "cassette", label: "Tape", note: "A flat cassette icon: the crescents curl into toothed reels inside the window and spin with a little wow." },
  { id: "subwoofer", label: "Subwoofer", note: "A speaker cabinet icon: the cone snaps on every beat and sound arcs glide out from it." },
  { id: "disc", label: "Disc", note: "Each pair of crescents closes into a ring of a flat disc on the logo's own tilt; the gaps sweep round as it spins." },
  { id: "speaker", label: "Speaker", note: "The same rings, each a little lower, so the cone sinks into the page around a dust cap; it pumps on the beat." },
  { id: "feedback", label: "Feedback", note: "The crescents chain into one spiral that spins like a tilted disc and swells louder each time round." },
  { id: "fork", label: "Tuning fork", note: "The inner pair closes into a fork; struck, it shivers at A 440 and the logo's rings pulse out from it." },
  { id: "headphones", label: "Headphones", note: "The outer crescents arch into a headband and cups, with a small logo playing between them." },
];

const GROUPS = [
  { label: "Sounds", shapes: SOUNDS, sequence: SOUNDS.map((s) => s.id) },
  { label: "Instruments", shapes: INSTRUMENTS, sequence: INSTRUMENTS.map((s) => s.id) },
];

const fadeUp = {
  initial: { opacity: 0, y: 20, filter: "blur(4px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, margin: "-80px" },
};
const spring = (i = 0) => ({ type: "spring" as const, stiffness: 100, damping: 30, delay: i * 0.08 });

const USAGE = [
  ["<VceezyLogo />", "hover to play (navbar default)"],
  ['<VceezyLogo morph="click" />', "tap to step through"],
  ['<VceezyLogo morph="loop" />', "autoplay while on screen"],
  ['<VceezyLogo shape="bass" />', "hold one shape"],
  ['<VceezyLogo shape={isPlaying ? "waveform" : null} />', "drive it from state"],
] as const;

function ShapePill({ label, on, onPick }: { label: string; on: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={cn(
        "h-9 px-4 rounded-[var(--radius-button)] text-sm font-medium transition-colors duration-150",
        "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-text-primary/40",
        on ? "bg-text-primary text-bg" : "text-text-secondary hover:text-text-primary hover:bg-accent-soft border border-border"
      )}
    >
      {label}
    </button>
  );
}

export default function LogoLab() {
  const reduced = useReducedMotion();
  const [shape, setShape] = useState<MorphName | null>(null);
  const [autoplay, setAutoplay] = useState(false);
  // Tapping the logo and autoplay both stay within the group last picked from.
  const [group, setGroup] = useState(GROUPS[0]);
  const active = group.shapes.find((s) => s.id === shape);

  const pick = (id: MorphName | null) => {
    setAutoplay(false);
    setShape(id);
  };

  return (
    <div className="flex flex-col gap-10">
      <motion.header {...fadeUp} transition={spring(0)} className="flex flex-col gap-3 max-w-2xl">
        <span className="font-mono text-xs tracking-[0.12em] uppercase text-text-muted">Brand lab</span>
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-text-primary">The logo, in motion</h1>
        <p className="text-base text-text-secondary leading-relaxed">
          The same eight brush strokes, bent by what a sound does: how it hits, presses, cancels, echoes, slips and
          stops. Pick one, tap the logo to step through, or let it play on its own.
        </p>
      </motion.header>

      {/* Stage */}
      <motion.section
        {...fadeUp}
        transition={spring(1)}
        aria-label="Logo stage"
        className="rounded-[var(--radius-card)] border border-black/[0.04] dark:border-border bg-surface shadow-[var(--shadow-card)] overflow-hidden"
      >
        <div className="relative flex items-center justify-center aspect-[16/10] sm:aspect-[2/1] px-6 sm:px-16">
          <VceezyLogo
            morph={autoplay ? "loop" : "click"}
            sequence={group.sequence}
            shape={autoplay ? undefined : shape}
            onShapeChange={pick}
            className="w-full max-w-[640px] h-auto text-text-primary rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-text-primary/30 focus-visible:ring-offset-8 focus-visible:ring-offset-surface"
          />
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-t border-border px-5 py-4 sm:px-6">
          <div role="radiogroup" aria-label="Shape" className="flex flex-col items-start gap-4">
            <ShapePill label="Logo" on={!autoplay && shape === null} onPick={() => pick(null)} />
            {GROUPS.map((g) => (
              <div key={g.label} role="group" aria-label={g.label} className="flex flex-col gap-2">
                <span aria-hidden="true" className="text-xs text-text-secondary">
                  {g.label}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {g.shapes.map((s) => (
                    <ShapePill
                      key={s.id}
                      label={s.label}
                      on={!autoplay && s.id === shape}
                      onPick={() => {
                        setGroup(g);
                        pick(s.id);
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={autoplay}
            onClick={() => setAutoplay((v) => !v)}
            className={cn(
              "h-9 px-4 shrink-0 self-start inline-flex items-center gap-2.5 rounded-[var(--radius-button)] text-sm font-medium transition-colors duration-150 border border-border",
              "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-text-primary/40",
              autoplay ? "text-text-primary bg-accent-soft" : "text-text-secondary hover:text-text-primary"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "relative h-4 w-7 rounded-full transition-colors duration-150",
                autoplay ? "bg-text-primary" : "bg-black/10 dark:bg-border"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 h-3 w-3 rounded-full bg-surface transition-[left] duration-150",
                  autoplay ? "left-3.5" : "left-0.5"
                )}
              />
            </span>
            Autoplay
          </button>
        </div>
      </motion.section>

      <motion.p
        {...fadeUp}
        transition={spring(2)}
        aria-live="polite"
        className="-mt-4 text-sm text-text-secondary leading-relaxed"
      >
        {reduced ? (
          "Animation is off because Reduce Motion is on in your system settings."
        ) : autoplay ? (
          `Autoplay: ${group.shapes.map((s) => s.label.toLowerCase()).join(" → ")}, looping while the logo is on screen.`
        ) : (
          <>
            <span className="text-text-primary font-medium">{active?.label ?? "Logo"}.</span>{" "}
            {active?.note ?? "Eight brush strokes at rest — always the exact vector logo."} Tap the logo for the
            next one.
          </>
        )}
      </motion.p>

      {/* Contexts */}
      <div className="grid gap-4 sm:grid-cols-2">
        <motion.section
          {...fadeUp}
          transition={spring(3)}
          aria-label="Navbar size"
          className="rounded-[var(--radius-card)] border border-black/[0.04] dark:border-border bg-surface shadow-[var(--shadow-card)] p-6 flex flex-col gap-6"
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-medium text-text-primary">In the navbar</h2>
            <p className="text-sm text-text-secondary">Actual size. Hover to play, move away to settle.</p>
          </div>
          <div className="flex items-center justify-center h-28 rounded-[var(--radius-panel)] bg-bg border border-border">
            <VceezyLogo className="text-text-primary" />
          </div>
        </motion.section>

        <motion.section
          {...fadeUp}
          transition={spring(4)}
          aria-label="Terminal theme"
          className="rounded-[var(--radius-card)] border border-black/[0.04] dark:border-border bg-surface shadow-[var(--shadow-card)] p-6 flex flex-col gap-6"
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-medium text-text-primary">Terminal theme</h2>
            <p className="text-sm text-text-secondary">Same shape as the stage, in the dark-mode palette.</p>
          </div>
          <div className="flex items-center justify-center h-28 rounded-[var(--radius-panel)] bg-[#050a05]">
            <VceezyLogo
              shape={autoplay ? undefined : shape}
              morph={autoplay ? "loop" : false}
              sequence={group.sequence}
              className="w-[200px] h-auto text-[#85FF89]"
            />
          </div>
        </motion.section>
      </div>

      {/* Usage */}
      <motion.section
        {...fadeUp}
        transition={spring(5)}
        aria-labelledby="usage-title"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1">
          <h2 id="usage-title" className="text-base font-medium text-text-primary">
            Use it anywhere
          </h2>
          <p className="text-sm text-text-secondary">
            One component, <code className="font-mono text-[13px]">VceezyLogo</code>. Reduced-motion users always get
            the still logo.
          </p>
        </div>
        <div className="rounded-[var(--radius-panel)] border border-border bg-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <tbody>
              {USAGE.map(([code, what]) => (
                <tr key={code} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 font-mono text-[13px] text-text-primary whitespace-nowrap">{code}</td>
                  <td className="px-5 py-3 text-text-secondary whitespace-nowrap">{what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.section>
    </div>
  );
}
