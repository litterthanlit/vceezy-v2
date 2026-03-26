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
      setActiveSection(null);
      setLoadingMsg(null);
      return;
    }

    const cmd = COMMANDS.find((c) => c.script === script);
    if (!cmd) return;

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

        {/* Footer CTA — always visible after boot */}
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
