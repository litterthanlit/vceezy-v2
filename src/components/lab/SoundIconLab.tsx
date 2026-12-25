"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { SoundIcon, SoundIconMorph, soundIconNames, type SoundIconName } from "@/components/icons/sound-icons";
import { cn } from "@/lib/cn";
import { useCalm } from "@/lib/useCalm";

const fadeUp = {
  initial: { opacity: 0, y: 20, filter: "blur(4px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, margin: "-80px" },
};
const spring = (i = 0) => ({ type: "spring" as const, stiffness: 100, damping: 30, delay: i * 0.08 });
const focusRing =
  "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-text-primary/40";

export default function SoundIconLab() {
  const reduced = useCalm();
  const [icon, setIcon] = useState<SoundIconName>(soundIconNames[0]);
  const [autoplay, setAutoplay] = useState(true);

  return (
    <section id="sound-icons" aria-labelledby="sound-icons-title" className="flex scroll-mt-24 flex-col gap-10">
      <motion.header {...fadeUp} transition={spring(0)} className="flex max-w-2xl flex-col gap-3">
        <h2 id="sound-icons-title" className="text-3xl font-medium tracking-tight text-text-primary sm:text-4xl">
          Sound icons
        </h2>
        <p className="text-base leading-relaxed text-text-secondary">
          Nine pieces of gear, each cut from one solid shape. The holes swim from one to the next, so a tape hub can
          end up as a speaker cone.
        </p>
      </motion.header>

      <motion.div
        {...fadeUp}
        transition={spring(1)}
        className="overflow-hidden rounded-[var(--radius-card)] border border-black/[0.04] bg-surface shadow-[var(--shadow-card)] dark:border-border"
      >
        <SoundIconMorph
          icon={icon}
          autoplay={autoplay}
          onIconChange={(next, by) => {
            if (by === "tap") setAutoplay(false);
            setIcon(next);
          }}
          className="aspect-square w-full rounded-t-[var(--radius-card)] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-text-primary/40 sm:aspect-[2/1]"
        />
        <div className="flex flex-col gap-4 border-t border-border px-5 py-4 sm:px-6">
          <div role="group" aria-label="Sound icon" className="grid grid-cols-3 gap-2 sm:grid-cols-9">
            {soundIconNames.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === icon}
                onClick={() => {
                  setAutoplay(false);
                  setIcon(name);
                }}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-[var(--radius-panel)] px-1 py-3 text-xs font-medium capitalize transition-colors duration-150",
                  focusRing,
                  name === icon
                    ? "bg-accent-soft text-text-primary"
                    : "text-text-secondary hover:bg-accent-soft hover:text-text-primary"
                )}
              >
                <SoundIcon name={name} size={44} />
                {name}
              </button>
            ))}
          </div>
          {!reduced && (
            <button
              type="button"
              aria-pressed={autoplay}
              onClick={() => setAutoplay((on) => !on)}
              className={cn(
                "h-11 self-start rounded-[var(--radius-button)] border border-border px-5 text-sm font-medium transition-colors duration-150",
                focusRing,
                autoplay ? "bg-text-primary text-bg" : "text-text-secondary hover:text-text-primary"
              )}
            >
              Autoplay
            </button>
          )}
        </div>
      </motion.div>
    </section>
  );
}
