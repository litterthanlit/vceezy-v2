"use client";

import { useState, useCallback, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import TerminalBoot from "@/components/terminal/TerminalBoot";
import TerminalPrompt, { COMMANDS, type CommandScript } from "@/components/terminal/TerminalPrompt";
import TransmissionSection from "@/components/archive/TransmissionSection";
import StatChip from "@/components/archive/StatChip";
import NoiseSeparator from "@/components/archive/NoiseSeparator";
import StemFlow from "@/components/archive/StemFlow";
import CrewCard from "@/components/archive/CrewCard";
import DataGutter from "@/components/archive/DataGutter";
import MidiKeyboard from "@/components/terminal/MidiKeyboard";
import DrumPad from "@/components/terminal/DrumPad";
import VceezyDAW from "@/components/daw/VceezyDAW";
import MatrixRain from "@/components/terminal/MatrixRain";
import TerminalWindow from "@/components/terminal/TerminalWindow";

const sectionAnim = {
  initial: { opacity: 0, y: 20, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, transition: { duration: 0.15 } },
  transition: { type: "spring" as const, stiffness: 100, damping: 30 },
};

export default function DarkTerminal() {
  const router = useRouter();
  const [phase, setPhase] = useState<"boot" | "ready">("boot");
  const [activeSection, setActiveSection] = useState<CommandScript | null>(null);
  const [loadingMsg, setLoadingMsg] = useState<string | null>(null);
  const [passwordMode, setPasswordMode] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [accessGranted, setAccessGranted] = useState(false);
  const [matrixActive, setMatrixActive] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);

  const handleBootComplete = useCallback(() => {
    setPhase("ready");
  }, []);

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

    if (script === "matrix") {
      setMatrixActive(true);
      return;
    }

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

  const showDirectory = activeSection === null && loadingMsg === null && !passwordMode && !accessGranted;

  const handleBack = useCallback(() => {
    setActiveSection(null);
    setLoadingMsg(null);
    setPasswordMode(false);
    setPasswordInput("");
    setPasswordError(false);
    setAccessGranted(false);
  }, []);

  const backButton = (
    <button
      type="button"
      onClick={handleBack}
      className="font-mono text-sm text-text-muted hover:text-accent transition-colors cursor-pointer mb-6"
    >
      ← npm run
    </button>
  );

  // Dynamic title for the window
  const windowTitle = activeSection
    ? `npm run ${activeSection}`
    : passwordMode
      ? "npm run merch"
      : "vercury — terminal";

  return (
    <>
      {matrixActive && (
        <MatrixRain onComplete={() => setMatrixActive(false)} duration={5000} />
      )}
      <DataGutter />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 md:px-8 min-h-dvh flex flex-col justify-center pt-20 sm:pt-24">
        {/* Terminal window with TV turn-on animation */}
        <motion.div
          initial={{ scaleY: 0.01, opacity: 1 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{
            scaleY: { duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.9 },
          }}
          style={{ transformOrigin: "center" }}
          className="relative"
        >
          {/* Green scan line glow during expand */}
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.6, delay: 1.5 }}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] pointer-events-none z-10"
            style={{
              background: "linear-gradient(90deg, transparent 0%, #85FF89 15%, #85FF89 85%, transparent 100%)",
              boxShadow: "0 0 15px 3px rgba(133,255,137,0.4), 0 0 40px 8px rgba(133,255,137,0.15)",
            }}
          />
        <TerminalWindow
          title={windowTitle}
          onClose={activeSection || passwordMode ? handleBack : undefined}
        >
          {/* CRT Logo — persistent */}
          {!activeSection && !passwordMode && !accessGranted && (
            <div className="mb-4 relative w-full max-w-[240px] sm:max-w-[300px]">
              <img
                src="/images/vceezy-logo-vector.svg"
                alt="VCEEZY"
                className="w-full h-auto brightness-110"
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: "repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(5,10,5,0.4) 2px, rgba(5,10,5,0.4) 4px)",
                  mixBlendMode: "multiply",
                }}
              />
            </div>
          )}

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

          {/* Password prompt for merch */}
          {passwordMode && !accessGranted && (
            <div className="font-mono text-sm mt-4 space-y-2">
              {backButton}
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
                  style={{ WebkitTextSecurity: "disc" } as React.CSSProperties}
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

          {/* Section content — animated in/out, directly inside the window */}
          <AnimatePresence mode="wait">
            {activeSection === "vercury" && (
              <motion.div key="vercury" {...sectionAnim} className="mt-4">
                {backButton}
                <div className="border border-error/40 p-6 sm:p-8 mb-6">
                  <h2 className="font-display text-[clamp(14px,3vw,20px)] text-error tracking-[4px] mb-6">
                    EMERGENCY MESSAGE
                  </h2>
                  <div className="space-y-4 text-sm text-text-secondary leading-relaxed">
                    <p>
                      If you are reading this, you&apos;re one of the last VCEEZY on Vercury.
                    </p>
                    <p>
                      We are under attack by Vrometheus. They are seeking our music energy source.
                    </p>
                    <p className="text-accent font-medium">
                      Evacuate or join the battle immediately.
                    </p>
                    <p>
                      What you need to know is in this space.
                    </p>
                    <p className="text-error font-medium tracking-[2px] uppercase pt-4 border-t border-error/20">
                      Good Luck.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {activeSection === "transmissions" && (
              <motion.div key="transmissions" {...sectionAnim} className="mt-4">
                {backButton}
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
              <motion.div key="operator" {...sectionAnim} className="mt-4">
                {backButton}
                <TransmissionSection id="006" codename="vcente!" date="CLASSIFIED" title="VCENTE!" year="FOUNDER // ARTIST // PRODUCER" dotColor="error">
                  <div className="border border-border-active p-5 mb-4 rounded-none">
                    <div className="w-[115px] rounded-none overflow-hidden mb-4">
                      <Image src="/images/vcente-dithered.jpg" alt="Vcente!" width={115} height={115} className="w-full h-auto" />
                    </div>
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
              <motion.div key="crew" {...sectionAnim} className="mt-4">
                {backButton}
                <TransmissionSection id="007" codename="crew" date="6 ACTIVE" title="CREW" year="THE TEAM">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <CrewCard name="BATTY HATTIE" role="V1 Artist" bio="OG day one. Peak British energy. Makes unhinged GIFs and talks spotted dick like it's a personality trait." darkImage="/images/team-batty-hattie-dithered.jpg" />
                    <CrewCard name="FISHWALLET" role="Community Manager" bio="Meme engine, audiophile carpenter, backyard farmer. If he's not building something, he's dropping a pun no one asked for." darkImage="/images/team-fishwallet-dithered.jpg" />
                    <CrewCard name="R3N_LY!" role="Mod / Collaborator" bio="OG, music fiend, HGraph Punk co-founder, Philly cat whisperer. GO BIRDS!" darkImage="/images/team-r3n-ly-dithered.jpg" />
                    <CrewCard name="LITT" role="Mod / Visual Artist" bio="Website architect, Discord guardian, LOST TAPES font mastermind. Mention Clipse or Kanye and he breaks from the matrix." darkImage="/images/team-litt-dithered.jpg" />
                    <CrewCard name="FRESH" role="Moderator" bio="VCEEZY OG, sushi and crypto obsessive. Posts stickers like an Olympic sport." darkImage="/images/team-fresh-dithered.jpg" />
                    <CrewCard name="ANN" role="3D Artist" bio="Mysterious wizard behind V2 and LOST TAPES. No one really knows her… which only makes her art hit harder." darkImage="/images/team-ann-dithered.jpg" />
                  </div>
                </TransmissionSection>
              </motion.div>
            )}

            {activeSection === "lost-tapes" && (
              <motion.div key="lost-tapes" {...sectionAnim} className="mt-4">
                {backButton}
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
              <motion.div key="collaborators" {...sectionAnim} className="mt-4">
                {backButton}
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

            {activeSection === "midi" && (
              <motion.div key="midi" {...sectionAnim} className="mt-4">
                {backButton}
                <MidiKeyboard />
              </motion.div>
            )}

            {activeSection === "drums" && (
              <motion.div key="drums" {...sectionAnim} className="mt-4">
                {backButton}
                <DrumPad />
              </motion.div>
            )}

            {activeSection === "daw" && (
              <motion.div key="daw" {...sectionAnim} className="mt-4">
                {backButton}
                <VceezyDAW variant="terminal" />
              </motion.div>
            )}
          </AnimatePresence>
        </TerminalWindow>
        </motion.div>

      </div>
    </>
  );
}
