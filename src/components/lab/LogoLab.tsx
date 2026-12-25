"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import VceezyLogo from "@/components/layout/VceezyLogo";
import type { MorphName } from "@/components/icons/logo-morph-data";
import { cn } from "@/lib/cn";
import { useCalm } from "@/lib/useCalm";

const SHAPES: { id: MorphName | null; label: string; note: string }[] = [
  { id: null, label: "Logo", note: "Eight brush strokes at rest — always the exact vector logo." },
  { id: "turntable", label: "Turntable", note: "Outer crescents cradle a tilted vinyl platter spinning at 33⅓ rpm beneath a razor tonearm slice." },
  { id: "woofer", label: "Woofer", note: "Stepped speaker cone cradled by the outer arcs around a gloss-cut dome, pumping on a 115 bpm kick." },
  { id: "tape", label: "Tape", note: "Chunky tilted cassette nestled inside the outer crescents with negative-space window and spinning hubs." },
  { id: "knob", label: "Knob", note: "Faceted tilted rotary synth dial whose wedge pointer sweeps a filter cutoff while the cradle breathes." },
  { id: "scratch", label: "Scratch", note: "Tilted vinyl disc sheared clean across a diagonal seam, rocking through a DJ baby-scratch groove." },
  { id: "play", label: "Play", note: "Eight crescents magnetically fuse into three wave-cut play slices pulsing forward on the beat." },
  { id: "loop", label: "Loop", note: "Twin fused stereo spools / infinity monolith with counter-orbiting lunar crescent cuts." },
  { id: "pads", label: "Pads", note: "A drum machine's grid lying on the table; the pads dip as a beat is tapped in." },
  { id: "keys", label: "Keys", note: "Seven piano keys running to the back of the room, pressed one by one through a slow arpeggio." },
  { id: "faders", label: "Faders", note: "Five mixer channels cut into one solid floor, each cap riding its own level." },
  { id: "drum", label: "Drum", note: "A roped drum seen from above; the sticks lift and strike in turn and the skin gives under them." },
  { id: "mic", label: "Mic", note: "A studio condenser hung in the crescents, which open and close with the voice." },
  { id: "note", label: "Note", note: "Two quavers under one arched beam, rocking from foot to foot on the beat." },
  { id: "disc", label: "Disc", note: "Each pair of crescents closes into a ring of a flat disc on the logo's own tilt; the gaps sweep round as it spins." },
  { id: "speaker", label: "Speaker", note: "The same rings, each a little lower, so the cone sinks into the page around a dust cap; it pumps on the beat." },
  { id: "waveform", label: "Waveform", note: "Flattens to a line, then plays the beat like Siri's wave: lobes swell, split, slide and cross." },
  { id: "bass", label: "Bass", note: "The rings collapse into a drop that bursts into a line of beads; every kick pumps it out to the logo's outer crescents." },
  { id: "808", label: "808", note: "The Siri wave in ink: filled waves swell on every hit, slide apart and cross, deepening where they overlap." },
  { id: "cassette", label: "Tape (legacy)", note: "A flat cassette icon: the crescents curl into toothed reels inside the window and spin with a little wow." },
  { id: "subwoofer", label: "Subwoofer (legacy)", note: "A speaker cabinet icon: the cone snaps on every beat and sound arcs glide out from it." },
  { id: "feedback", label: "Feedback", note: "The crescents chain into one spiral that spins like a tilted disc and swells louder each time round." },
  { id: "fork", label: "Tuning fork", note: "The inner pair closes into a fork; struck, it shivers at A 440 and the logo's rings pulse out from it." },
  { id: "headphones", label: "Headphones", note: "The outer crescents arch into a headband and cups, with a small logo playing between them." },
];

const SEQUENCE: readonly MorphName[] = ["turntable", "woofer", "tape", "knob", "scratch", "play", "loop", "pads", "keys", "faders", "drum", "mic", "note"];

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

export default function LogoLab() {
  const reduced = useCalm();
  const [shape, setShape] = useState<MorphName | null>(null);
  const [autoplay, setAutoplay] = useState(false);
  const active = SHAPES.find((s) => s.id === shape) ?? SHAPES[0];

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
          The same eight brush strokes become a waveform, a speaker and a tape. Pick a shape, tap the logo to step
          through them, or let it play on its own.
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
            sequence={SEQUENCE}
            shape={autoplay ? undefined : shape}
            onShapeChange={pick}
            className="w-full max-w-[640px] h-auto text-text-primary rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-text-primary/30 focus-visible:ring-offset-8 focus-visible:ring-offset-surface"
          />
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-t border-border px-5 py-4 sm:px-6">
          <div role="radiogroup" aria-label="Shape" className="flex flex-wrap gap-1.5">
            {SHAPES.map((s) => {
              const on = !autoplay && s.id === shape;
              return (
                <button
                  key={s.label}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => pick(s.id)}
                  className={cn(
                    "h-9 px-4 rounded-[var(--radius-button)] text-sm font-medium transition-colors duration-150",
                    "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-text-primary/40",
                    on
                      ? "bg-text-primary text-bg"
                      : "text-text-secondary hover:text-text-primary hover:bg-accent-soft border border-border"
                  )}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={autoplay}
            onClick={() => setAutoplay((v) => !v)}
            className={cn(
              "h-9 px-4 inline-flex items-center gap-2.5 rounded-[var(--radius-button)] text-sm font-medium transition-colors duration-150 border border-border",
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
          "Autoplay: waveform → bass → 808 → tape, looping while the logo is on screen."
        ) : (
          <>
            <span className="text-text-primary font-medium">{active.label}.</span> {active.note} Tap the logo for the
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
              sequence={SEQUENCE}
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
