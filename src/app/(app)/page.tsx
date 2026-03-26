"use client";

// VCEEZY Home Page — Dual-layout marketing page
//
// Light mode: modern SaaS marketing page (Stripe/Linear/Vercel aesthetic)
// Dark mode: terminal/hacker aesthetic (preserved exactly from previous design)
//
// Pattern: This file is a Client Component. Metadata is exported from
// src/app/(app)/layout.tsx or the root layout. The `metadata` export
// has been moved to avoid the server/client component conflict.

import { useState, useEffect, useRef } from "react";
import { motion, useReducedMotion, useInView } from "framer-motion";
import TransmissionSection from "@/components/archive/TransmissionSection";
import StatChip from "@/components/archive/StatChip";
import NoiseSeparator from "@/components/archive/NoiseSeparator";
import DataGutter from "@/components/archive/DataGutter";
import StemFlow from "@/components/archive/StemFlow";
import CrewCard from "@/components/archive/CrewCard";
import TerminalButton from "@/components/ui/TerminalButton";
import Link from "next/link";
import ScrollVideoHero from "@/components/landing/ScrollVideoHero";
import { COLLECTION } from "@/data/collection";

// ---------------------------------------------------------------------------
// Fade-in-up animation variant for light mode sections
// Spring-based physics (Emil Kowalski style) — blur-in + y offset
// ---------------------------------------------------------------------------

function useFadeUp(delay = 0) {
  const reduced = useReducedMotion();
  return {
    initial: reduced ? { opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 0, y: 20, filter: "blur(4px)" },
    whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
    viewport: { once: true, margin: "-80px" },
    transition: {
      type: "spring" as const,
      stiffness: 100,
      damping: 30,
      mass: 1,
      delay,
    },
  };
}

// ---------------------------------------------------------------------------
// Glitch reveal text — scrambled characters gradually decode into real text
// ---------------------------------------------------------------------------

const GLITCH_POOL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ#!*@:"/;.+-=';

function GlitchText({ text, className, delay = 0, duration = 10 }: { text: string; className?: string; delay?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const [display, setDisplay] = useState(() =>
    text.split("").map((c) => c === " " ? " " : GLITCH_POOL[Math.floor(Math.random() * GLITCH_POOL.length)]).join("")
  );
  const revealed = useRef<boolean[]>(new Array(text.length).fill(false));

  useEffect(() => {
    if (!isInView) return;

    const chars = text.split("");
    let revealCount = 0;
    let delayTimer: ReturnType<typeof setTimeout>;
    let scrambleInterval: ReturnType<typeof setInterval>;
    let revealTimeout: ReturnType<typeof setTimeout>;

    const scheduleReveal = () => {
      // Calculate interval from target duration
      const nonSpaceCount = chars.filter((c) => c !== " ").length;
      const avgInterval = (duration * 1000) / Math.max(nonSpaceCount, 1);
      const wait = avgInterval * 0.5 + Math.random() * avgInterval;
      revealTimeout = setTimeout(() => {
        const unrevealed = chars.map((_, i) => i).filter((i) => !revealed.current[i] && chars[i] !== " ");
        if (unrevealed.length === 0) {
          revealCount = chars.length;
          clearInterval(scrambleInterval);
          setDisplay(text);
          return;
        }
        // Fully random pick
        const idx = unrevealed[Math.floor(Math.random() * unrevealed.length)];
        revealed.current[idx] = true;
        revealCount++;

        if (revealCount >= chars.filter((c) => c !== " ").length) {
          clearInterval(scrambleInterval);
          setDisplay(text);
        } else {
          scheduleReveal();
        }
      }, wait);
    };

    delayTimer = setTimeout(() => {
      // Scramble continuously
      scrambleInterval = setInterval(() => {
        setDisplay(
          chars.map((c, i) => {
            if (revealed.current[i]) return c;
            if (c === " ") return " ";
            // 30% chance to keep same char for a frame (less jittery)
            if (Math.random() < 0.3) return display[i] ?? GLITCH_POOL[0];
            return GLITCH_POOL[Math.floor(Math.random() * GLITCH_POOL.length)];
          }).join("")
        );
      }, 80);

      scheduleReveal();
    }, delay);

    return () => {
      clearTimeout(delayTimer);
      clearInterval(scrambleInterval);
      clearTimeout(revealTimeout);
    };
  }, [isInView]); // intentionally only trigger once on view

  return (
    <motion.span
      ref={ref}
      className={className}
      initial={{ opacity: 0.3, filter: "blur(3px)" }}
      animate={isInView ? { opacity: 1, filter: "blur(0px)" } : {}}
      transition={{ type: "spring", stiffness: 40, damping: 20, delay: delay / 1000 }}
    >
      {display.split("").map((char, i) => (
        <motion.span
          key={i}
          animate={revealed.current?.[i]
            ? { opacity: 1, y: 0 }
            : { opacity: [0.4, 0.9, 0.5], y: [0, -1, 1, 0] }
          }
          transition={revealed.current?.[i]
            ? { type: "spring", stiffness: 300, damping: 20 }
            : { duration: 0.8, repeat: Infinity, repeatType: "mirror" as const }
          }
          style={{ display: "inline-block", minWidth: char === " " ? "0.25em" : undefined }}
        >
          {char}
        </motion.span>
      ))}
    </motion.span>
  );
}

// ---------------------------------------------------------------------------
// LIGHT MODE — SaaS marketing page
// ---------------------------------------------------------------------------

function LightHomePage() {
  const fadeUp = useFadeUp(0);

  // Staggered hero words
  const heroWords = "A Universe of Sound".split(" ");

  // Timeline entries
  const timeline = [
    {
      year: "2021",
      title: "The Beginning",
      desc: "Founded in 2021 as the first music NFT community on Hedera. VCEEZY pioneered new ways for artists to connect directly with fans and set the stage for a new era of music.",
    },
    {
      year: "2021",
      title: "V1: The First Transmission",
      desc: "Released November 2021 with 111 limited 2D NFTs. 10 Classic designs with 10 editions each. 10 animated Ultra Rare 1/1s. The One, the ultimate fusion of every design. 25 numbered VIP Membership CDs in silver and green. The YGMI airdrop followed, with only 15 ever minted. Sold out instantly.",
    },
    {
      year: "2022",
      title: "V2: Expansion of the Universe",
      desc: "The first 500 of a 1,000-piece collection. Each 3D handcrafted NFT combined clean design with bold storytelling. Even through an unexpected Hedera network outage, V2 sold out within minutes.",
    },
    {
      year: "2023",
      title: "The Liftoff",
      desc: "Co-founded The Liftoff, the first token-gated concert series on Hedera. Featured Grammy-nominated Nikki Flores and Heartbreak Alumni. Exclusive access, live music, and next generation experiences for holders only.",
    },
    {
      year: "2024",
      title: "HIP-920: Setting the Standard",
      desc: "Co-authored HIP-920, the first music NFT metadata standard on Hedera. Established the framework for transparent royalties, credits, and creative ownership across the network.",
    },
    {
      year: "2024",
      title: "Behind Closed Doors",
      desc: "Hosted private Discord Q&As with Nikki Flores and Heartbreak Alumni, giving collectors direct access to artists in authentic, unfiltered conversations.",
    },
    {
      year: "2025",
      title: "LOST TAPES",
      desc: "A preview of the first dynamic Web3 music experience. LOST TAPES is alive, interactive, and ever-evolving, turning unreleased music into a shared creative journey.",
    },
    {
      year: "Coming",
      title: "V2: The Final Drop",
      desc: "The conclusion of the V2 era. 500 handcrafted NFTs completing the 1,000-piece collection. New characters, traits, and lore expanding the universe.",
    },
    {
      year: "_ _ _",
      title: "The Next Transmission",
      desc: "The next transmission is loading. Only those tuned in will hear it first.",
    },
  ];

  // Stem cards for Lost Tapes section
  const stems = [
    { num: "01", name: "Foundation", label: "Drums" },
    { num: "02", name: "The Voice Arrives", label: "Vocals" },
    { num: "03", name: "The Groove Takes Shape", label: "Guitars" },
    { num: "04", name: "Full Energy Unlocks", label: "Full Stack" },
  ];

  // Artist stats
  const artistStats = [
    { value: "Multi-platinum", label: "Recording Artist" },
    { value: "#1 Billboard", label: "Chart Achievement" },
    { value: "Rihanna Credits", label: "Production Credits" },
  ];

  // Team data
  const crew = [
    {
      name: "BATTY HATTIE",
      role: "V1 Artist",
      bio: "OG day one. Peak British energy. Makes unhinged GIFs and talks spotted dick like it's a personality trait.",
      image: "/images/team-batty-hattie.jpg",
    },
    {
      name: "FISHWALLET",
      role: "Community Manager",
      bio: "Meme engine, audiophile carpenter, backyard farmer. If he's not building something, he's dropping a pun no one asked for.",
      image: "/images/team-fishwallet.jpg",
    },
    {
      name: "R3N_LY!",
      role: "Mod / Collaborator",
      bio: "OG, music fiend, HGraph Punk co-founder, Philly cat whisperer. GO BIRDS!",
      image: "/images/team-r3n-ly.jpg",
    },
    {
      name: "LITT",
      role: "Mod / Visual Artist",
      bio: "Website architect, Discord guardian, LOST TAPES font mastermind. Mention Clipse or Kanye and he breaks from the matrix.",
      image: "/images/team-litt.jpg",
    },
    {
      name: "FRESH",
      role: "Moderator",
      bio: "VCEEZY OG, sushi and crypto obsessive. Posts stickers like an Olympic sport.",
      image: "/images/team-fresh.jpg",
    },
    {
      name: "ANN",
      role: "3D Artist",
      bio: "Mysterious wizard behind V2 and LOST TAPES. No one really knows her… which only makes her art hit harder.",
      image: "/images/team-ann.jpg",
    },
  ];

  return (
    <div className="dark:hidden bg-[--color-bg]">

      {/* ─────────────────────────────────────────────
          0. SCROLL VIDEO INTRO — cinematic entrance
      ───────────────────────────────────────────── */}
      <ScrollVideoHero />

      {/* ─────────────────────────────────────────────
          1. HERO
      ───────────────────────────────────────────── */}
      <section
        aria-labelledby="hero-heading"
        className="relative w-full px-6 sm:px-8 pt-16 pb-24 overflow-hidden"
      >
        <div className="relative z-10 max-w-5xl mx-auto">
          {/* Thin horizontal rule separator */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            whileInView={{ scaleX: 1, opacity: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ type: "spring", stiffness: 100, damping: 30 }}
            className="w-12 h-px bg-[--color-border-active] mb-10 origin-left"
            aria-hidden="true"
          />

          {/* Headline — staggered word-by-word reveal with spring physics */}
          <h1
            id="hero-heading"
            className="font-heading text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[--color-text-primary] mb-6"
            aria-label="A Universe of Sound"
          >
            {heroWords.map((word, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{
                  type: "spring",
                  stiffness: 100,
                  damping: 30,
                  delay: i * 0.08,
                }}
                className="inline-block mr-[0.25em] last:mr-0"
                aria-hidden="true"
              >
                {word}
              </motion.span>
            ))}
          </h1>

          {/* Subtitle */}
          <motion.p
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.4 }}
            className="text-lg text-[--color-text-secondary] font-normal max-w-2xl mb-10 leading-relaxed"
          >
            VCEEZY is a new form of music. Alive, evolving and connected. Built
            for a future where fans don&apos;t just listen&nbsp;— they own a
            piece of the experience.
          </motion.p>

          {/* CTAs */}
          <motion.div
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.5 }}
            className="flex flex-col sm:flex-row gap-3 justify-start"
          >
            <Link
              href="/player"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-medium text-sm text-white shadow-[--shadow-card] transition-all duration-150 ease-out hover:scale-[1.02] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] active:scale-[0.97] active:shadow-[0_1px_2px_rgba(0,0,0,0.1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[--color-accent]"
              style={{ background: "var(--color-accent)" }}
            >
              Listen Now
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <Link
              href="/collection"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-medium text-sm border transition-all duration-150 ease-out hover:scale-[1.02] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] hover:bg-[--color-surface] active:scale-[0.97] active:shadow-[0_1px_2px_rgba(0,0,0,0.1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[--color-accent]"
              style={{
                color: "var(--color-text-secondary)",
                borderColor: "var(--color-border)",
                background: "transparent",
              }}
            >
              Browse Collection
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────
          2. WHAT IS VCEEZY — Feature cards
      ───────────────────────────────────────────── */}
      <section
        aria-labelledby="what-heading"
        className="w-full px-6 sm:px-8 py-24"
      >
        <div className="max-w-5xl mx-auto">
        <motion.div className="mb-14" {...fadeUp}>
          <div className="overflow-hidden">
            <motion.h2
              id="what-heading"
              initial={{ clipPath: "inset(100% 0 0 0)" }}
              whileInView={{ clipPath: "inset(0% 0 0 0)" }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ type: "spring", stiffness: 80, damping: 30 }}
              className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-[--color-text-primary] mb-3"
            >
              What is VCEEZY?
            </motion.h2>
          </div>
          <p className="text-base text-[--color-text-secondary] max-w-xl">
            Music has never been alive. Fans have never truly owned it. We
            create immersive, dynamic music experiences that put you at the
            center of the sound universe. Through collectible music pieces
            called Frequencies and LOST TAPES, we&apos;re rewriting how music
            is created, shared and experienced.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 — Own */}
          <motion.article
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0 }}
            whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className="rounded-3xl bg-white border border-black/[0.04] shadow-[--shadow-card] overflow-hidden"
          >
            <div className="p-8">
              <h3 className="text-lg font-medium text-[--color-text-primary] mb-2">
                Own
              </h3>
              <p className="text-sm text-[--color-text-secondary] leading-relaxed">
                Collect unique music NFTs that evolve. Your collection, your sound.
              </p>
            </div>
            <div className="relative h-64 sm:h-72 bg-gradient-to-br from-stone-100 via-neutral-50 to-stone-50">
              {/* Primary mockup card */}
              <div className="absolute top-6 left-6 right-6 bg-white/90 backdrop-blur rounded-2xl p-4 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-neutral-200 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[--color-text-primary]">Lost Tape #047</div>
                    <div className="text-xs text-[--color-text-muted]">Vcente! · 2025</div>
                  </div>
                  <div className="ml-auto text-xs font-medium text-[--color-text-muted] shrink-0">Owned</div>
                </div>
              </div>
              {/* Secondary depth card */}
              <div className="absolute bottom-6 left-10 right-4 bg-white/70 backdrop-blur rounded-2xl p-3 shadow-md">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-neutral-200 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[--color-text-secondary] truncate">Lost Tape #012</div>
                    <div className="text-[10px] text-[--color-text-muted]">3 stems collected</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.article>

          {/* Card 2 — Listen */}
          <motion.article
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.08 }}
            whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className="rounded-3xl bg-white border border-black/[0.04] shadow-[--shadow-card] overflow-hidden"
          >
            <div className="p-8">
              <h3 className="text-lg font-medium text-[--color-text-primary] mb-2">
                Listen
              </h3>
              <p className="text-sm text-[--color-text-secondary] leading-relaxed">
                Stream music directly from the blockchain. No middlemen, pure sound.
              </p>
            </div>
            <div className="relative h-64 sm:h-72 bg-gradient-to-br from-neutral-100 via-stone-100 to-neutral-50">
              {/* Primary mockup card */}
              <div className="absolute top-6 left-6 right-6 bg-white/90 backdrop-blur rounded-2xl p-4 shadow-lg">
                <div className="text-xs font-medium text-[--color-text-muted] uppercase tracking-wide mb-2">Now Playing</div>
                <div className="text-sm font-medium text-[--color-text-primary]">Genesis — Track 03</div>
                <div className="mt-3 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                  <div className="h-full w-2/3 bg-neutral-300 rounded-full" aria-hidden="true" />
                </div>
                <div className="mt-2 flex justify-between text-[10px] text-[--color-text-muted]">
                  <span>1:24</span>
                  <span>2:07</span>
                </div>
              </div>
              {/* Secondary depth card */}
              <div className="absolute bottom-6 left-10 right-4 bg-white/70 backdrop-blur rounded-2xl p-3 shadow-md">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-neutral-300 flex items-center justify-center shrink-0" aria-hidden="true">
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="white"><path d="M2 1.5l4 2.5-4 2.5V1.5z" /></svg>
                  </div>
                  <div className="text-xs text-[--color-text-secondary] font-medium">Up next: Track 04</div>
                </div>
              </div>
            </div>
          </motion.article>

          {/* Card 3 — Connect */}
          <motion.article
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.16 }}
            whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className="rounded-3xl bg-white border border-black/[0.04] shadow-[--shadow-card] overflow-hidden"
          >
            <div className="p-8">
              <h3 className="text-lg font-medium text-[--color-text-primary] mb-2">
                Connect
              </h3>
              <p className="text-sm text-[--color-text-secondary] leading-relaxed">
                Join a community of artists and fans building the future of music.
              </p>
            </div>
            <div className="relative h-64 sm:h-72 bg-gradient-to-br from-stone-50 via-neutral-100 to-stone-50">
              {/* Primary mockup card */}
              <div className="absolute top-6 left-6 right-6 bg-white/90 backdrop-blur rounded-2xl p-4 shadow-lg">
                <div className="text-xs font-medium text-[--color-text-muted] uppercase tracking-wide mb-3">Community</div>
                <div className="flex gap-6">
                  <div>
                    <div className="text-lg font-medium text-[--color-text-primary]">1,111</div>
                    <div className="text-xs text-[--color-text-muted]">Holders</div>
                  </div>
                  <div>
                    <div className="text-lg font-medium text-[--color-text-primary]">47</div>
                    <div className="text-xs text-[--color-text-muted]">Artists</div>
                  </div>
                  <div>
                    <div className="text-lg font-medium text-[--color-text-primary]">5+</div>
                    <div className="text-xs text-[--color-text-muted]">Years</div>
                  </div>
                </div>
              </div>
              {/* Secondary depth card */}
              <div className="absolute bottom-6 left-10 right-4 bg-white/70 backdrop-blur rounded-2xl p-3 shadow-md">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-1.5" aria-hidden="true">
                    <div className="w-5 h-5 rounded-full bg-neutral-300 border border-white" />
                    <div className="w-5 h-5 rounded-full bg-neutral-400 border border-white" />
                    <div className="w-5 h-5 rounded-full bg-neutral-200 border border-white" />
                  </div>
                  <div className="text-xs text-[--color-text-secondary] font-medium">3 new members today</div>
                </div>
              </div>
            </div>
          </motion.article>
        </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────
          3. HISTORY — Timeline
      ───────────────────────────────────────────── */}
      <section
        id="history"
        aria-labelledby="history-heading"
        className="w-full py-24 px-6 sm:px-8"
        style={{ background: "var(--color-bg)" }}
      >
        <div className="max-w-5xl mx-auto">
          <motion.div className="mb-16" {...fadeUp}>
            <div>
              <motion.h2
                id="history-heading"
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ type: "spring", stiffness: 100, damping: 30 }}
                className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-[--color-text-primary] mb-4"
              >
                History
              </motion.h2>
            </div>
            <p className="text-base text-[--color-text-secondary]">
              From 2021 to today.
            </p>
          </motion.div>

          {/* Timeline — clean list, no vertical rule or dots */}
          <ol aria-label="VCEEZY milestones">
            {timeline.map((entry, i) => {
              const isLast = i === timeline.length - 1;
              return (
              <motion.li
                key={entry.title}
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: i * 0.08 }}
                className="mb-10 last:mb-0"
              >
                <span
                  className="text-xs font-medium tracking-wide uppercase mb-1 block text-[--color-text-muted]"
                >
                  {isLast ? <GlitchText text={entry.year} delay={300} duration={3} /> : entry.year}
                </span>
                <h3 className="text-xl font-medium text-[--color-text-primary] mb-1">
                  {isLast ? <GlitchText text={entry.title} delay={1000} duration={5} /> : entry.title}
                </h3>
                <p className="text-base text-[--color-text-secondary] leading-relaxed">
                  {isLast ? <GlitchText text={entry.desc} delay={2000} duration={10} /> : entry.desc}
                </p>
              </motion.li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ─────────────────────────────────────────────
          4. V1 COLLECTION
      ───────────────────────────────────────────── */}
      <section
        aria-labelledby="v1-heading"
        className="w-full py-24 px-6 sm:px-8"
      >
        <div className="max-w-5xl mx-auto">
          <motion.div className="mb-14" {...fadeUp}>
            <div>
              <motion.h2
                id="v1-heading"
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ type: "spring", stiffness: 100, damping: 30 }}
                className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-[--color-text-primary] mb-4"
              >
                The V1 Collection
              </motion.h2>
            </div>
            <p className="text-base text-[--color-text-secondary] max-w-xl leading-relaxed">
              The First Transmission. Released November 12, 2021, V1 was one of
              the first NFT collections minted on Hedera. 111 pieces featuring
              10 &ldquo;Classic&rdquo; designs with 10 editions each, 10
              animated &ldquo;Ultra Rare&rdquo; 1/1s, and &ldquo;The
              One,&rdquo; the ultimate fusion of every design. With no
              launchpads or NFT infrastructure on Hedera, the drop launched
              entirely on Discord and sold out instantly. 25 numbered VIP
              Membership CDs in silver and green granted exclusive access to
              private channels and insider perks. The YGMI airdrop followed,
              with only 15 ever minted — a rare token of the earliest
              believers. V1 marked the birth of the VCEEZY universe.
            </p>
          </motion.div>

          {/* 5 V1 NFT showcase — staggered reveal */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {[
              { image: "/images/v1/classics/college-bear.png", name: "College Bear", desc: "Classic · 10 editions" },
              { image: "/images/v1/classics/808-bear.png", name: "808 Bear", desc: "Classic · 10 editions" },
              { image: "/images/v1/ultra-rare/veezus-bear-ur.gif", name: "Veezus Bear UR", desc: "Ultra Rare · 1/1" },
              { image: "/images/v1/classics/yay-bear.png", name: "Yay Bear", desc: "Classic · 10 editions" },
              { image: "/images/v1/special/the-one.gif", name: "The One", desc: "Special · 1/1" },
            ].map((item, i) => (
              <motion.div
                key={item.name}
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{
                  type: "spring",
                  stiffness: 100,
                  damping: 30,
                  delay: i * 0.08,
                }}
                whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
                className="rounded-2xl border border-black/[0.04] overflow-hidden bg-white shadow-[--shadow-card]"
              >
                <div className="aspect-square overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3">
                  <p className="text-xs font-medium text-[--color-text-primary] truncate">
                    {item.name}
                  </p>
                  <p className="text-[10px] text-[--color-text-muted]">
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────
          5. V2 COLLECTION
      ───────────────────────────────────────────── */}
      <section
        aria-labelledby="v2-heading"
        className="w-full py-24 px-6 sm:px-8"
      >
        <div className="max-w-5xl mx-auto">
          <motion.div className="mb-14" {...fadeUp}>
            <div>
              <motion.h2
                id="v2-heading"
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ type: "spring", stiffness: 100, damping: 30 }}
                className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-[--color-text-primary] mb-4"
              >
                The V2 Collection
              </motion.h2>
            </div>
            <p className="text-base text-[--color-text-secondary] max-w-xl leading-relaxed">
              Expansion of the Universe. Released October 26, 2022, V2 launched
              the next evolution of the VCEEZY universe. The first 500 of a
              1,000-piece collection, each 3D handcrafted NFT combined clean
              design with bold storytelling, expanding the universe and
              deepening its lore. Every piece was built to stand the test of
              time while pushing the limits of visual artistry. Even through an
              unexpected Hedera network outage, V2 sold out within minutes,
              proving that vision and community cannot be stalled. V2
              didn&apos;t just expand the universe. It proved the signal could
              not be stopped.
            </p>
          </motion.div>

          {/* 5 V2 NFT showcase — staggered reveal */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {[7, 42, 128, 263, 401].map((serial, i) => {
              const nft = COLLECTION.find((n) => n.serialNumber === serial);
              if (!nft) return null;
              return (
                <motion.div
                  key={serial}
                  initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                  whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{
                    type: "spring",
                    stiffness: 100,
                    damping: 30,
                    delay: i * 0.08,
                  }}
                  whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
                  className="rounded-2xl border border-black/[0.04] overflow-hidden bg-white shadow-[--shadow-card]"
                >
                  <div className="aspect-square overflow-hidden">
                    <img
                      src={nft.image}
                      alt={nft.name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-medium text-[--color-text-primary] truncate">
                      {nft.name}
                    </p>
                    <p className="text-[10px] text-[--color-text-muted]">
                      #{nft.serialNumber} of 500
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────
          6. LOST TAPES — Feature section
      ───────────────────────────────────────────── */}
      <section
        id="lost-tapes"
        aria-labelledby="lost-tapes-heading"
        className="w-full py-24 px-6 sm:px-8"
      >
        <div className="max-w-5xl mx-auto">
          <motion.div className="mb-14" {...fadeUp}>
            <div>
              <motion.h2
                id="lost-tapes-heading"
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ type: "spring", stiffness: 100, damping: 30 }}
                className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-[--color-text-primary] mb-4"
              >
                Lost Tapes
              </motion.h2>
            </div>
            <p className="text-base text-[--color-text-secondary] max-w-xl leading-relaxed">
              Music has been static for centuries. LOST TAPES changes that.
              Fans and collectors step inside the creative process,
              collaborating with Vcente! and select artists to unlock tracks
              that evolve in real time. Songs exist as stems waiting to be
              discovered. Collect, combine, and complete them to bring the full
              song to life. With dynamic NFTs, a song has no fixed end. It
              evolves, adapts and transforms in ways never before possible.
            </p>
          </motion.div>

          {/* Stem cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stems.map((stem, i) => (
              <motion.div
                key={stem.num}
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: i * 0.08 }}
                whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
                className="rounded-3xl bg-white border border-black/[0.04] shadow-[--shadow-card] p-8"
              >
                <div className="text-xs font-medium tracking-widest uppercase mb-3 text-[--color-text-muted]">
                  {stem.num}
                </div>
                <div className="text-sm font-medium text-[--color-text-primary] mb-1">
                  {stem.name}
                </div>
                <div className="text-xs text-[--color-text-muted] uppercase tracking-wide">
                  {stem.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────
          7. THE LIFTOFF
      ───────────────────────────────────────────── */}
      <section
        aria-labelledby="liftoff-heading"
        className="w-full py-24 px-6 sm:px-8"
      >
        <div className="max-w-5xl mx-auto">
          <motion.div className="mb-14" {...fadeUp}>
            <span className="inline-block text-xs font-medium tracking-widest uppercase mb-4 text-[--color-text-muted]">
              Live Events
            </span>
            <div>
              <motion.h2
                id="liftoff-heading"
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ type: "spring", stiffness: 100, damping: 30 }}
                className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-[--color-text-primary] mb-4"
              >
                The Liftoff
              </motion.h2>
            </div>
            <p className="text-base text-[--color-text-secondary] max-w-xl leading-relaxed">
              Live Frequencies. The first ever token-gated concert series on
              Hedera, hosted in person by Vcente! in collaboration with VCEEZY
              and Hgraph Punks. Exclusive access, live music, and next
              generation experiences for holders only. Early shows set the
              standard. Future transmissions will push music, technology and
              community even further with hints of LOST TAPES coming to life.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:max-w-[72%]">
            {["/images/liftoff-1.png", "/images/liftoff-2.png", "/images/liftoff-3.png"].map((src, i) => (
              <motion.div
                key={src}
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
                className="overflow-hidden rounded-2xl"
              >
                <img
                  src={src}
                  alt={`The Liftoff event photo ${i + 1}`}
                  className="w-full h-auto"
                  loading="lazy"
                />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────
          8. ARTIST — Vcente!
      ───────────────────────────────────────────── */}
      <section
        aria-labelledby="artist-heading"
        className="w-full py-24 px-6 sm:px-8"
        style={{ background: "var(--color-bg)" }}
      >
        <div className="max-w-5xl mx-auto">
          <motion.div className="mb-12" {...fadeUp}>
            <div>
              <motion.h2
                id="artist-heading"
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ type: "spring", stiffness: 100, damping: 30 }}
                className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-[--color-text-primary] mb-4"
              >
                Founder
              </motion.h2>
            </div>
          </motion.div>

          <motion.div
            {...fadeUp}
            whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className="rounded-3xl bg-white border border-black/[0.04] shadow-[--shadow-card] overflow-hidden"
          >
            <div className="p-8">
              <div className="w-48 rounded-2xl overflow-hidden mb-2">
                <img
                  src="/images/vcente.png"
                  alt="Vcente!"
                  className="w-full h-auto"
                />
              </div>
              <h3 className="text-lg font-medium text-[--color-text-primary] mb-1">
                Vcente!
              </h3>
              <p className="text-sm text-[--color-text-muted] mb-5">
                Founder · Artist · Producer
              </p>
              <p className="text-sm text-[--color-text-secondary] leading-relaxed mb-6">
                Vcente! is a multi-platinum, #1 Billboard-winning artist,
                songwriter and producer whose work includes some of the
                world&apos;s most influential artists, including Rihanna. After
                years inside the traditional system, he saw where music stopped
                evolving, where creativity became formula and connection faded.
                In 2021, he founded VCEEZY, a living music universe born on
                Planet Vercury, where music evolves, artists own their art and
                fans become part of the experience. He co-authored HIP-920, the
                first on-chain music metadata standard on Hedera and
                co-founded The Liftoff, the first token-gated concert series on
                the network. Now, through LOST TAPES, he continues to push the
                boundaries of music, blending technology, sound and story into
                a living archive that grows over time.
              </p>
              <div className="flex flex-wrap gap-6">
                {artistStats.map((stat) => (
                  <div key={stat.label}>
                    <div className="text-sm font-medium text-[--color-text-primary]">
                      {stat.value}
                    </div>
                    <div className="text-xs text-[--color-text-muted] mt-0.5">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────
          9. TEAM
      ───────────────────────────────────────────── */}
      <section
        aria-labelledby="team-heading"
        className="w-full py-24 px-6 sm:px-8"
        style={{ background: "var(--color-bg)" }}
      >
        <div className="max-w-5xl mx-auto">
          <motion.div className="mb-12" {...fadeUp}>
            <div>
              <motion.h2
                id="team-heading"
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ type: "spring", stiffness: 100, damping: 30 }}
                className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-[--color-text-primary] mb-4"
              >
                The Team
              </motion.h2>
            </div>
            <p className="text-base text-[--color-text-secondary]">
              The crew behind the universe.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {crew.map((member, i) => (
              <motion.div
                key={member.name}
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: i * 0.08 }}
              >
                <CrewCard
                  name={member.name}
                  role={member.role}
                  bio={member.bio}
                  image={member.image}
                />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────
          10. COLLABORATORS
      ───────────────────────────────────────────── */}
      <section
        aria-labelledby="collaborators-heading"
        className="w-full py-24 px-6 sm:px-8"
        style={{ background: "var(--color-accent-soft)" }}
      >
        <div className="max-w-5xl mx-auto">
          <motion.div className="mb-12" {...fadeUp}>
            <div>
              <motion.h2
                id="collaborators-heading"
                initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ type: "spring", stiffness: 100, damping: 30 }}
                className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-[--color-text-primary]"
              >
                Collaborators
              </motion.h2>
            </div>
          </motion.div>

          <ul className="divide-y divide-[--color-border]" aria-label="VCEEZY collaborators">
            {[
              { name: "Batty Hattie", role: "V1/V2 art collaborator" },
              { name: "Ann Retro", role: "V2 art collaborator" },
              { name: "Ethan Avila", role: "V2 art collaborator" },
              { name: "Turtle Moon", role: "Launch collaborator" },
              { name: "HGraph Punks", role: "The Liftoff & VCEEZY Punks" },
            ].map((collab, i) => (
              <motion.li
                key={collab.name}
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: i * 0.08 }}
                className="flex items-baseline gap-4 py-4"
              >
                <span className="font-medium text-[--color-text-primary] min-w-[10rem]">
                  {collab.name}
                </span>
                <span className="text-sm text-[--color-text-muted]">
                  {collab.role}
                </span>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* ─────────────────────────────────────────────
          11. FOOTER CTA
      ───────────────────────────────────────────── */}
      <section
        aria-labelledby="cta-heading"
        className="w-full py-32 px-6 sm:px-8"
      >
        <motion.div
          className="max-w-5xl mx-auto text-center"
          initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ type: "spring", stiffness: 100, damping: 30 }}
        >
          <div className="mb-5">
            <motion.h2
              id="cta-heading"
              initial={{ clipPath: "inset(100% 0 0 0)" }}
              whileInView={{ clipPath: "inset(0% 0 0 0)" }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ type: "spring", stiffness: 80, damping: 30, delay: 0.05 }}
              className="font-heading text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[--color-text-primary]"
            >
              Enter The Universe
            </motion.h2>
          </div>
          <p className="text-lg text-[--color-text-secondary] mb-10 leading-relaxed">
            Experience the future of music. Join the sonic journey.
          </p>
          <Link
            href="/player"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full font-medium text-base text-white shadow-[--shadow-card] transition-all duration-150 ease-out hover:scale-[1.02] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] active:scale-[0.97] active:shadow-[0_1px_2px_rgba(0,0,0,0.1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[--color-accent]"
            style={{ background: "var(--color-accent)" }}
          >
            Tap In
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </motion.div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DARK MODE — Terminal/hacker aesthetic (preserved exactly)
// ---------------------------------------------------------------------------

function DarkHomePage() {
  return (
    <div className="hidden dark:block">
      <DataGutter />

      <div className="max-w-3xl mx-auto px-6 sm:px-8 pt-20 pb-16">

        {/* Page header */}
        <div className="text-center mb-12">
          <h1 className="font-display text-[clamp(20px,5vw,36px)] text-accent tracking-[6px] mb-3 text-balance">
            ARCHIVE
          </h1>
          <p className="text-sm text-text-muted tracking-[3px] uppercase">
            › transmission log // vceezy data stream
          </p>
        </div>

        {/* System status */}
        <div className="flex items-center justify-between text-sm text-text-muted border border-border px-4 py-2.5 mb-10">
          <span>› system online</span>
          <span className="tabular-nums">transmission_count: 8</span>
          <span className="tabular-nums">network: hedera_mainnet</span>
        </div>

        {/* TRANSMISSION_001 — GENESIS */}
        <TransmissionSection
          id="001"
          codename="genesis"
          date="2021.11.12"
          title="THE FIRST TRANSMISSION"
          year="2021 — V1 COLLECTION"
        >
          <p className="text-sm text-text-secondary leading-relaxed mb-4 text-pretty">
            Founded in 2021 as the first music NFT community on Hedera. VCEEZY
            pioneered new ways for artists to connect directly with fans.
            Released November 12, 2021, V1 was one of the first NFT collections
            minted on Hedera. 10 &quot;Classic&quot; designs with 10 editions
            each. 10 animated &quot;Ultra Rare&quot; 1/1s. &quot;The One,&quot;
            the ultimate fusion of every design. Sold out instantly. 25 numbered
            &quot;VIP Membership&quot; CDs in silver and green granted exclusive
            access. The &quot;YGMI&quot; airdrop followed, with only 15 ever
            minted.
          </p>
          <div>
            <StatChip value="111" label="pieces" />
            <StatChip value="10" label="ultra rares" />
            <StatChip value="25" label="VIP CDs" />
          </div>
        </TransmissionSection>

        <NoiseSeparator />

        {/* TRANSMISSION_002 — EXPANSION */}
        <TransmissionSection
          id="002"
          codename="expansion"
          date="2022.10.26"
          title="EXPANSION OF THE UNIVERSE"
          year="2022 — V2 COLLECTION"
        >
          <p className="text-sm text-text-secondary leading-relaxed mb-4 text-pretty">
            The first 500 of a 1,000-piece collection. Each 3D handcrafted NFT
            combined clean design with bold storytelling, expanding the VCEEZY
            universe. Even through an unexpected Hedera network outage, V2 sold
            out within minutes. V2 didn&apos;t just expand the universe. It
            proved the signal could not be stopped.
          </p>
          <div>
            <StatChip value="1000" label="total pieces" />
            <StatChip value="3D" label="handcrafted" />
          </div>
        </TransmissionSection>

        <NoiseSeparator />

        {/* TRANSMISSION_003 — LIFTOFF */}
        <TransmissionSection
          id="003"
          codename="liftoff"
          date="2023"
          title="THE LIFTOFF"
          year="2023 — LIVE FREQUENCIES"
        >
          <p className="text-sm text-text-secondary leading-relaxed mb-4 text-pretty">
            The first ever token-gated concert series on Hedera. Hosted in
            person by Vcente! in collaboration with HGraph Punks. Featured
            Grammy-nominated Nikki Flores and Heartbreak Alumni. Exclusive
            access, live music, and next generation experiences for holders
            only.
          </p>
          <div>
            <StatChip value="1st" label="token-gated on hedera" />
          </div>
        </TransmissionSection>

        <NoiseSeparator />

        {/* TRANSMISSION_004 — STANDARD */}
        <TransmissionSection
          id="004"
          codename="standard"
          date="2024"
          title="HIP-920"
          year="2024 — SETTING THE STANDARD"
        >
          <p className="text-sm text-text-secondary leading-relaxed text-pretty">
            Co-authored HIP-920, the first music NFT metadata standard on
            Hedera. Established the framework for transparent royalties,
            credits, and creative ownership across the network. Hosted private
            Discord Q&amp;As with Nikki Flores and Heartbreak Alumni, giving
            collectors direct access to artists in authentic, unfiltered
            conversations.
          </p>
        </TransmissionSection>

        <NoiseSeparator />

        {/* TRANSMISSION_005 — LOST TAPES */}
        <TransmissionSection
          id="005"
          codename="lost_tapes"
          date="2025"
          title="LOST TAPES"
          year="2025 — DYNAMIC MUSIC"
        >
          <p className="text-sm text-text-secondary leading-relaxed mb-4 text-pretty">
            Music has been static for centuries. LOST TAPES changes that. Fans
            and collectors step inside the creative process, collaborating with
            Vcente! and select artists to unlock tracks that evolve in real
            time. Songs exist as stems waiting to be discovered. Collect,
            combine, and complete them to bring the full song to life.
          </p>
          <StemFlow />
          <div className="mt-4">
            <StatChip value="∞" label="evolving" />
            <StatChip value="5" label="stem layers" />
          </div>
        </TransmissionSection>

        <NoiseSeparator />

        {/* OPERATOR FILE — VCENTE! */}
        <TransmissionSection
          id="006"
          codename="vcente!"
          date="CLASSIFIED"
          title="VCENTE!"
          year="FOUNDER // ARTIST // PRODUCER"
          dotColor="error"
        >
          <div className="border border-border-active p-5 mb-4 rounded-none">
            <div className="space-y-1">
              {[
                ["Status", "Multi-platinum, #1 Billboard"],
                ["Credits", "Rihanna, and more"],
                ["Founded", "VCEEZY, 2021"],
                ["Standard", "HIP-920 co-author"],
                [
                  "Mission",
                  "Challenge the status quo. Design the music of tomorrow.",
                ],
              ].map(([key, val]) => (
                <div key={key} className="flex gap-3 text-sm">
                  <span className="text-text-muted uppercase tracking-[1px] text-sm min-w-[80px] shrink-0 font-medium">
                    {key}
                  </span>
                  <span className="text-text-secondary">{val}</span>
                </div>
              ))}
            </div>
            <p className="text-sm text-text-secondary leading-relaxed mt-4 pt-4 border-t border-border text-pretty">
              After years inside the traditional system, he saw where music
              stopped evolving — where creativity became formula and connection
              faded. In 2021, he founded VCEEZY, a living music universe born
              on Planet Vercury, where music evolves, artists own their art and
              fans become part of the experience. And you&apos;re invited.
            </p>
          </div>
        </TransmissionSection>

        <NoiseSeparator />

        {/* CREW MANIFEST */}
        <TransmissionSection
          id="007"
          codename="crew"
          date="6 ACTIVE"
          title="CREW"
          year="THE TEAM"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <CrewCard
              name="BATTY HATTIE"
              role="V1 Artist"
              bio="OG day one. Peak British energy. Makes unhinged GIFs and talks spotted dick like it's a personality trait."
            />
            <CrewCard
              name="FISHWALLET"
              role="Community Manager"
              bio="Meme engine, audiophile carpenter, backyard farmer. If he's not building something, he's dropping a pun no one asked for."
            />
            <CrewCard
              name="R3N_LY!"
              role="Mod / Collaborator"
              bio="OG, music fiend, HGraph Punk co-founder, Philly cat whisperer. GO BIRDS!"
            />
            <CrewCard
              name="LITT"
              role="Mod / Visual Artist"
              bio="Website architect, Discord guardian, LOST TAPES font mastermind. Mention Clipse or Kanye and he breaks from the matrix."
            />
            <CrewCard
              name="FRESH"
              role="Moderator"
              bio="VCEEZY OG, sushi and crypto obsessive. Posts stickers like an Olympic sport."
            />
            <CrewCard
              name="ANN"
              role="3D Artist"
              bio="Mysterious wizard behind V2 and LOST TAPES. No one really knows her… which only makes her art hit harder."
            />
          </div>
        </TransmissionSection>

        <NoiseSeparator />

        {/* SIGNAL PARTNERS */}
        <TransmissionSection
          id="008"
          codename="signal_partners"
          date=""
          title="COLLABORATORS"
          year="SIGNAL PARTNERS"
        >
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

        {/* FOOTER CTA */}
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
            the next transmission is loading. only those tuned in will hear it
            first.
          </p>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// PAGE — render both, CSS handles which one is visible
// ---------------------------------------------------------------------------

export default function HomePage() {
  return (
    <>
      <LightHomePage />
      <DarkHomePage />
    </>
  );
}
