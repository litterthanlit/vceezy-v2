"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import CrewCard from "@/components/archive/CrewCard";
import { COLLECTION } from "@/data/collection";
import { useFadeUp } from "./animations";

// ---------------------------------------------------------------------------
// Glitch reveal text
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
      scrambleInterval = setInterval(() => {
        setDisplay(
          chars.map((c, i) => {
            if (revealed.current[i]) return c;
            if (c === " ") return " ";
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
  }, [isInView]); // eslint-disable-line react-hooks/exhaustive-deps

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
// Data
// ---------------------------------------------------------------------------

const timeline = [
  { year: "2021", title: "The Beginning", desc: "Founded in 2021 as the first music NFT community on Hedera. VCEEZY pioneered new ways for artists to connect directly with fans and set the stage for a new era of music." },
  { year: "2021", title: "V1: The First Transmission", desc: "Released November 2021 with 111 limited 2D NFTs. 10 Classic designs with 10 editions each. 10 animated Ultra Rare 1/1s. The One, the ultimate fusion of every design. 25 numbered VIP Membership CDs in silver and green. The YGMI airdrop followed, with only 15 ever minted. Sold out instantly." },
  { year: "2022", title: "V2: Expansion of the Universe", desc: "The first 500 of a 1,000-piece collection. Each 3D handcrafted NFT combined clean design with bold storytelling. Even through an unexpected Hedera network outage, V2 sold out within minutes." },
  { year: "2023", title: "The Liftoff", desc: "Co-founded The Liftoff, the first token-gated concert series on Hedera. Featured Grammy-nominated Nikki Flores and Heartbreak Alumni. Exclusive access, live music, and next generation experiences for holders only." },
  { year: "2024", title: "HIP-920: Setting the Standard", desc: "Co-authored HIP-920, the first music NFT metadata standard on Hedera. Established the framework for transparent royalties, credits, and creative ownership across the network." },
  { year: "2024", title: "Behind Closed Doors", desc: "Hosted private Discord Q&As with Nikki Flores and Heartbreak Alumni, giving collectors direct access to artists in authentic, unfiltered conversations." },
  { year: "2025", title: "LOST TAPES", desc: "A preview of the first dynamic Web3 music experience. LOST TAPES is alive, interactive, and ever-evolving, turning unreleased music into a shared creative journey." },
  { year: "Coming", title: "V2: The Final Drop", desc: "The conclusion of the V2 era. 500 handcrafted NFTs completing the 1,000-piece collection. New characters, traits, and lore expanding the universe." },
  { year: "_ _ _", title: "The Next Transmission", desc: "The next transmission is loading. Only those tuned in will hear it first." },
];

const stems = [
  { num: "01", name: "Foundation", label: "Drums" },
  { num: "02", name: "The Voice Arrives", label: "Vocals" },
  { num: "03", name: "The Groove Takes Shape", label: "Guitars" },
  { num: "04", name: "Full Energy Unlocks", label: "Full Stack" },
  { num: "05", name: "Complete", label: "Full Stack" },
];

const artistStats = [
  { value: "Multi-platinum", label: "Recording Artist" },
  { value: "#1 Billboard", label: "Chart Achievement" },
  { value: "Rihanna Credits", label: "Production Credits" },
];

const crew = [
  { name: "BATTY HATTIE", role: "V1 Artist", bio: "OG day one. Peak British energy. Makes unhinged GIFs and talks spotted dick like it's a personality trait.", image: "/images/team-batty-hattie.jpg" },
  { name: "FISHWALLET", role: "Community Manager", bio: "Meme engine, audiophile carpenter, backyard farmer. If he's not building something, he's dropping a pun no one asked for.", image: "/images/team-fishwallet.jpg" },
  { name: "R3N_LY!", role: "Mod / Collaborator", bio: "OG, music fiend, HGraph Punk co-founder, Philly cat whisperer. GO BIRDS!", image: "/images/team-r3n-ly.jpg" },
  { name: "LITT", role: "Mod / Visual Artist", bio: "Website architect, Discord guardian, LOST TAPES font mastermind. Mention Clipse or Kanye and he breaks from the matrix.", image: "/images/team-litt.jpg" },
  { name: "FRESH", role: "Moderator", bio: "VCEEZY OG, sushi and crypto obsessive. Posts stickers like an Olympic sport.", image: "/images/team-fresh.jpg" },
  { name: "ANN", role: "3D Artist", bio: "Mysterious wizard behind V2 and LOST TAPES. No one really knows her\u2026 which only makes her art hit harder.", image: "/images/team-ann.jpg" },
];

const collaborators = [
  { name: "Batty Hattie", role: "V1/V2 art collaborator" },
  { name: "Ann Retro", role: "V2 art collaborator" },
  { name: "Ethan Avila", role: "V2 art collaborator" },
  { name: "Turtle Moon", role: "Launch collaborator" },
  { name: "HGraph Punks", role: "The Liftoff & VCEEZY Punks" },
];

const v1Showcase = [
  { image: "/images/v1/classics/college-bear.png", name: "College Bear", desc: "Classic \u00b7 10 editions" },
  { image: "/images/v1/classics/808-bear.png", name: "808 Bear", desc: "Classic \u00b7 10 editions" },
  { image: "/images/v1/ultra-rare/veezus-bear-ur.gif", name: "Veezus Bear UR", desc: "Ultra Rare \u00b7 1/1" },
  { image: "/images/v1/classics/yay-bear.png", name: "Yay Bear", desc: "Classic \u00b7 10 editions" },
  { image: "/images/v1/special/the-one.gif", name: "The One", desc: "Special \u00b7 1/1" },
];

// ---------------------------------------------------------------------------
// Section Components
// ---------------------------------------------------------------------------

export function AboutVceezySection() {
  const fadeUp = useFadeUp(0);
  const heroWords = "A Universe of Sound".split(" ");

  return (
    <div>
      <h1 className="font-heading text-3xl sm:text-4xl font-semibold tracking-tight text-[--color-text-primary] mb-6">
        {heroWords.map((word, i) => (
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
            className="inline-block mr-[0.25em] last:mr-0"
          >
            {word}
          </motion.span>
        ))}
      </h1>

      <motion.p
        {...fadeUp}
        transition={{ ...fadeUp.transition, delay: 0.3 }}
        className="text-lg text-[--color-text-secondary] font-normal max-w-2xl mb-10 leading-relaxed"
      >
        VCEEZY is a new form of music. Alive, evolving and connected. Built for a future where fans
        don&apos;t just listen&nbsp;&mdash; they own a piece of the experience.
      </motion.p>

      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.4 }} className="text-base text-[--color-text-secondary] max-w-xl leading-relaxed mb-4">
        Music has never been alive. Fans have never truly owned it. We create immersive, dynamic music
        experiences that put you at the center of the sound universe. Through collectible music pieces
        called Frequencies (V1 + V2) and LOST TAPES, we&apos;re rewriting how music is created, shared and experienced.
      </motion.p>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.48 }} className="text-base text-[--color-text-secondary] max-w-xl leading-relaxed mb-8">
        Fans and collaborators enter this universe to explore, collect, and shape the evolution of sound. The era of passive music is over. Welcome to the next frequency.
      </motion.p>

      <div className="flex flex-col sm:flex-row gap-3">
        <Link href="/player" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-medium text-sm text-white" style={{ background: "var(--color-accent)" }}>
          Listen Now
        </Link>
        <Link href="/collection" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-medium text-sm border border-[--color-border] text-[--color-text-secondary]">
          Browse Collection
        </Link>
      </div>
    </div>
  );
}

export function CollectionSection() {
  const fadeUp = useFadeUp(0);

  return (
    <div>
      {/* V1 */}
      <motion.h2 {...fadeUp} className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-4">
        The V1 Collection
      </motion.h2>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="text-sm text-[--color-text-secondary] max-w-xl leading-relaxed mb-6">
        The First Transmission. 111 pieces featuring 10 Classic designs, 10 Ultra Rare 1/1s, and The One.
      </motion.p>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-12">
        {v1Showcase.map((item, i) => (
          <motion.div
            key={item.name}
            initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
            whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className="rounded-2xl border border-black/[0.04] overflow-hidden bg-white shadow-[--shadow-card]"
          >
            <div className="aspect-square overflow-hidden relative">
              <Image src={item.image} alt={item.name} fill sizes="(max-width: 640px) 50vw, 20vw" className="object-cover" />
            </div>
            <div className="p-2.5">
              <p className="text-xs font-medium text-[--color-text-primary] truncate">{item.name}</p>
              <p className="text-[10px] text-[--color-text-muted]">{item.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* V2 */}
      <motion.h2 {...fadeUp} className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-4">
        The V2 Collection
      </motion.h2>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="text-sm text-[--color-text-secondary] max-w-xl leading-relaxed mb-6">
        500 handcrafted 3D NFTs. Sold out within minutes.
      </motion.p>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {[7, 42, 128, 263, 401].map((serial, i) => {
          const nft = COLLECTION.find((n) => n.serialNumber === serial);
          if (!nft) return null;
          return (
            <motion.div
              key={serial}
              initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
              whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
              className="rounded-2xl border border-black/[0.04] overflow-hidden bg-white shadow-[--shadow-card]"
            >
              <div className="aspect-square overflow-hidden relative">
                <Image src={nft.image} alt={nft.name} fill sizes="(max-width: 640px) 50vw, 20vw" className="object-cover" />
              </div>
              <div className="p-2.5">
                <p className="text-xs font-medium text-[--color-text-primary] truncate">{nft.name}</p>
                <p className="text-[10px] text-[--color-text-muted]">#{nft.serialNumber} of 500</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export function CollectionV1Section() {
  const fadeUp = useFadeUp(0);
  return (
    <div>
      <motion.h2 {...fadeUp} className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-4">
        The V1 Collection
      </motion.h2>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="text-sm text-[--color-text-secondary] max-w-2xl leading-relaxed mb-4">
        Founded in 2021 as the first music NFT community on Hedera. Released November 12, 2021, V1 was one of the first NFT collections minted on Hedera. 10 &quot;Classic&quot; designs with 10 editions each. 10 animated &quot;Ultra Rare&quot; 1/1s. &quot;The One,&quot; the ultimate fusion of every design. Sold out instantly.
      </motion.p>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.12 }} className="text-sm text-[--color-text-secondary] max-w-2xl leading-relaxed mb-4">
        25 numbered &quot;VIP Membership&quot; CDs in silver and green granted exclusive access. The &quot;YGMI&quot; airdrop followed, with only 15 ever minted.
      </motion.p>
      <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.16 }} className="flex flex-wrap gap-3 mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-black/[0.04] text-[--color-text-secondary]">111 pieces</span>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-black/[0.04] text-[--color-text-secondary]">10 ultra rares</span>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-black/[0.04] text-[--color-text-secondary]">25 VIP CDs</span>
      </motion.div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {v1Showcase.map((item, i) => (
          <motion.div
            key={item.name}
            initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
            whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className="rounded-2xl border border-black/[0.04] overflow-hidden bg-white shadow-[--shadow-card]"
          >
            <div className="aspect-square overflow-hidden relative">
              <Image src={item.image} alt={item.name} fill sizes="(max-width: 640px) 50vw, 20vw" className="object-cover" />
            </div>
            <div className="p-2.5">
              <p className="text-xs font-medium text-[--color-text-primary] truncate">{item.name}</p>
              <p className="text-[10px] text-[--color-text-muted]">{item.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function CollectionV2Section() {
  const fadeUp = useFadeUp(0);
  return (
    <div>
      <motion.h2 {...fadeUp} className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-4">
        The V2 Collection
      </motion.h2>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="text-sm text-[--color-text-secondary] max-w-2xl leading-relaxed mb-4">
        The first 500 of a 1,000-piece collection. Each 3D handcrafted NFT combined clean design with bold storytelling, expanding the VCEEZY universe. Even through an unexpected Hedera network outage, V2 sold out within minutes. V2 didn&apos;t just expand the universe. It proved the signal could not be stopped.
      </motion.p>
      <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.12 }} className="flex flex-wrap gap-3 mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-black/[0.04] text-[--color-text-secondary]">1000 total pieces</span>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-black/[0.04] text-[--color-text-secondary]">3D handcrafted</span>
      </motion.div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {[7, 42, 128, 263, 401].map((serial, i) => {
          const nft = COLLECTION.find((n) => n.serialNumber === serial);
          if (!nft) return null;
          return (
            <motion.div
              key={serial}
              initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
              whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
              className="rounded-2xl border border-black/[0.04] overflow-hidden bg-white shadow-[--shadow-card]"
            >
              <div className="aspect-square overflow-hidden relative">
                <Image src={nft.image} alt={nft.name} fill sizes="(max-width: 640px) 50vw, 20vw" className="object-cover" />
              </div>
              <div className="p-2.5">
                <p className="text-xs font-medium text-[--color-text-primary] truncate">{nft.name}</p>
                <p className="text-[10px] text-[--color-text-muted]">#{nft.serialNumber} of 500</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export function HistorySection() {
  const fadeUp = useFadeUp(0);

  return (
    <div>
      <motion.h2 {...fadeUp} className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-3">
        History
      </motion.h2>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="text-base text-[--color-text-secondary] mb-10">
        From 2021 to today.
      </motion.p>

      <ol>
        {timeline.map((entry, i) => {
          const isLast = i === timeline.length - 1;
          return (
            <motion.li
              key={entry.title}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: i * 0.08 }}
              className="mb-8 last:mb-0"
            >
              <span className="text-xs font-medium tracking-wide uppercase mb-1 block text-[--color-text-muted]">
                {isLast ? <GlitchText text={entry.year} delay={300} duration={3} /> : entry.year}
              </span>
              <h3 className="text-lg font-medium text-[--color-text-primary] mb-1">
                {isLast ? <GlitchText text={entry.title} delay={1000} duration={5} /> : entry.title}
              </h3>
              <p className="text-sm text-[--color-text-secondary] leading-relaxed">
                {isLast ? <GlitchText text={entry.desc} delay={2000} duration={10} /> : entry.desc}
              </p>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

export function LostTapesSection() {
  const fadeUp = useFadeUp(0);

  return (
    <div>
      <motion.h2 {...fadeUp} className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-3">
        Lost Tapes
      </motion.h2>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="text-sm text-[--color-text-secondary] max-w-2xl leading-relaxed mb-4">
        Music has been static for centuries. LOST TAPES changes that. Fans and collectors step inside the creative process, collaborating with Vcente! and select artists to unlock tracks that evolve in real time. Songs exist as stems waiting to be discovered. Collect, combine, and complete them to bring the full song to life.
      </motion.p>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.10 }} className="text-sm text-[--color-text-secondary] max-w-2xl leading-relaxed mb-4">
        With dynamic NFTs, a song has no fixed end. It evolves, adapts and transforms in ways never before possible. This is music alive. Music infinite. Music built by vision, powered by the community and unlocked by those who participate.
      </motion.p>
      <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.12 }} className="flex flex-wrap gap-3 mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-black/[0.04] text-[--color-text-secondary]">&infin; evolving</span>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-black/[0.04] text-[--color-text-secondary]">5 stem layers</span>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stems.map((stem, i) => (
          <motion.div
            key={stem.num}
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: i * 0.08 }}
            whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className="rounded-2xl bg-white border border-black/[0.04] shadow-[--shadow-card] p-6"
          >
            <div className="text-xs font-medium tracking-widest uppercase mb-3 text-[--color-text-muted]">{stem.num}</div>
            <div className="text-sm font-medium text-[--color-text-primary] mb-1">{stem.name}</div>
            <div className="text-xs text-[--color-text-muted] uppercase tracking-wide">{stem.label}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function LiftoffSection() {
  const fadeUp = useFadeUp(0);

  return (
    <div>
      <span className="inline-block text-xs font-medium tracking-widest uppercase mb-4 text-[--color-text-muted]">Live Events</span>
      <motion.h2 {...fadeUp} className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-3">
        The Liftoff
      </motion.h2>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="text-sm text-[--color-text-secondary] max-w-2xl leading-relaxed mb-4">
        The first ever token-gated concert series on Hedera, hosted in person by Vcente! in collaboration with VCEEZY and Hgraph Punks. Exclusive access, live music, and next generation experiences for holders only. Early shows set the standard. Future transmissions will push music, technology and community even further with hints of LOST TAPES coming to life.
      </motion.p>
      <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.12 }} className="flex flex-wrap gap-3 mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-black/[0.04] text-[--color-text-secondary]">1st token-gated on Hedera</span>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {["/images/liftoff-1.png", "/images/liftoff-2.png", "/images/liftoff-3.png"].map((src, i) => (
          <motion.div
            key={src}
            initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
            className="overflow-hidden rounded-xl"
          >
            <Image src={src} alt={`The Liftoff event photo ${i + 1}`} width={600} height={400} className="w-full h-auto" />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function AboutVcenteSection() {
  const fadeUp = useFadeUp(0);

  return (
    <div>
      <motion.h2 {...fadeUp} className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-6">
        Founder
      </motion.h2>

      <motion.div {...fadeUp} className="rounded-2xl bg-white border border-black/[0.04] shadow-[--shadow-card] overflow-hidden p-8">
        <div className="w-40 rounded-xl overflow-hidden mb-3">
          <Image src="/images/vcente.png" alt="Vcente!" width={160} height={160} className="w-full h-auto" />
        </div>
        <h3 className="text-lg font-medium text-[--color-text-primary] mb-1">Vcente!</h3>
        <p className="text-sm text-[--color-text-muted] mb-4">Founder &middot; Artist &middot; Producer</p>
        <p className="text-sm text-[--color-text-secondary] leading-relaxed mb-4">
          Vcente! is a multi-platinum, #1 Billboard-winning artist, songwriter and producer whose work includes some of the world&apos;s most influential artists, including Rihanna.
        </p>
        <p className="text-sm text-[--color-text-secondary] leading-relaxed mb-4">
          After years inside the traditional system, he saw where music stopped evolving, where creativity became formula and connection faded. That&apos;s when he built something new.
        </p>
        <p className="text-sm text-[--color-text-secondary] leading-relaxed mb-4">
          In 2021, he founded VCEEZY, a living music universe born on Planet Vercury, where music evolves, artists own their art and fans become part of the experience. He launched VCEEZY V1 and V2 as early transmissions, deliberately curating the first explorers, collectors and builders to shape this new world.
        </p>
        <p className="text-sm text-[--color-text-secondary] leading-relaxed mb-4">
          He co-authored HIP-920, the first on-chain music metadata standard on Hedera and co-founded The Liftoff, the first token-gated concert series on the network.
        </p>
        <p className="text-sm text-[--color-text-secondary] leading-relaxed mb-4">
          Now, through LOST TAPES, he continues to push the boundaries of music, blending technology, sound and story into a living archive that grows over time. His mission is to challenge the status quo and design the music of tomorrow. And you&apos;re invited.
        </p>
        <div className="flex flex-wrap gap-6">
          {artistStats.map((stat) => (
            <div key={stat.label}>
              <div className="text-sm font-medium text-[--color-text-primary]">{stat.value}</div>
              <div className="text-xs text-[--color-text-muted] mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

export function TeamSection() {
  const fadeUp = useFadeUp(0);

  return (
    <div>
      <motion.h2 {...fadeUp} className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-3">
        The Team
      </motion.h2>
      <motion.p {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="text-base text-[--color-text-secondary] mb-8">
        The crew behind the universe.
      </motion.p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {crew.map((member, i) => (
          <motion.div key={member.name} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.08 }}>
            <CrewCard name={member.name} role={member.role} bio={member.bio} image={member.image} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function CollaboratorsSection() {
  const fadeUp = useFadeUp(0);

  return (
    <div>
      <motion.h2 {...fadeUp} className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-8">
        Collaborators
      </motion.h2>

      <ul className="divide-y divide-[--color-border]">
        {collaborators.map((collab, i) => (
          <motion.li
            key={collab.name}
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: i * 0.08 }}
            className="flex items-baseline gap-4 py-4"
          >
            <span className="font-medium text-[--color-text-primary] min-w-[10rem]">{collab.name}</span>
            <span className="text-sm text-[--color-text-muted]">{collab.role}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

export function PlayerPreviewSection() {
  return (
    <div className="text-center py-8">
      <div className="mb-6">
        <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-neutral-100 to-neutral-50 flex items-center justify-center mb-4">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path d="M12 8l12 8-12 8V8z" fill="var(--color-text-secondary)" />
          </svg>
        </div>
        <h2 className="font-heading text-2xl font-medium tracking-tight text-[--color-text-primary] mb-2">
          VCEEZY Player
        </h2>
        <p className="text-sm text-[--color-text-secondary] max-w-md mx-auto mb-6">
          Stream music directly from the blockchain. Connect your wallet to see what you own.
        </p>
      </div>
      <Link
        href="/player"
        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-medium text-sm text-white"
        style={{ background: "var(--color-accent)" }}
      >
        Open Player
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </div>
  );
}
