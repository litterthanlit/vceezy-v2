"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import BootSequence, { Phase } from "./BootSequence";
import Starfield from "./Starfield";
import { usePortalAudio } from "./usePortalAudio";
import TerminalButton from "@/components/ui/TerminalButton";
import StatusText from "@/components/ui/StatusText";

const atOrAfter = (current: Phase, target: Phase): boolean => {
  const order: Phase[] = [
    "blank",
    "status",
    "logo",
    "subtitle",
    "panels",
    "enter",
    "complete",
  ];
  return order.indexOf(current) >= order.indexOf(target);
};

const systemLogRows = [
  { key: "Project", value: "VCEEZY" },
  { key: "Founded", value: "2021" },
  { key: "Founder", value: "VCENTE!" },
  { key: "Network", value: "HEDERA" },
  { key: "Collection", value: "1,111 NFTs" },
  { key: "Status", value: "ACTIVE" },
];

export default function Portal() {
  const [isWarping, setIsWarping] = useState(false);
  const router = useRouter();
  const { startAmbient, triggerWarp, stopAll } = usePortalAudio();
  const hasInteracted = useRef(false);

  // Start audio on first interaction
  useEffect(() => {
    const handler = () => {
      if (!hasInteracted.current) {
        hasInteracted.current = true;
        startAmbient();
      }
    };
    window.addEventListener("mousemove", handler, { once: true });
    window.addEventListener("click", handler, { once: true });
    return () => {
      window.removeEventListener("mousemove", handler);
      window.removeEventListener("click", handler);
      stopAll();
    };
  }, [startAmbient, stopAll]);

  // Warp on Enter click
  const handleEnter = useCallback(() => {
    setIsWarping(true);
    triggerWarp();
    setTimeout(() => {
      router.push("/player");
    }, 1200);
  }, [triggerWarp, router]);

  return (
    <BootSequence>
      {(phase) => (
        <>
          <Starfield isWarping={isWarping} />

          {/* Warp flash overlay */}
          <motion.div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1,
              pointerEvents: "none",
            }}
            animate={
              isWarping
                ? { backgroundColor: "rgba(133,255,137,0.15)" }
                : { backgroundColor: "rgba(133,255,137,0)" }
            }
            transition={{ duration: 0.4 }}
          />

          <motion.div
            animate={
              isWarping
                ? { opacity: 0, scale: 1.5 }
                : { opacity: 1, scale: 1 }
            }
            transition={{ duration: 0.8 }}
            style={{ position: "relative", zIndex: 2 }}
          >
            <div className="min-h-dvh flex flex-col items-center justify-center relative">
              {/* Inline styles for logo glitch pseudo-elements */}
              <style>{`
                .logo-glitch {
                  position: relative;
                  display: inline-block;
                }
                .logo-glitch::before,
                .logo-glitch::after {
                  content: attr(data-text);
                  position: absolute;
                  top: 0;
                  left: 0;
                  width: 100%;
                  height: 100%;
                  font-family: inherit;
                  font-size: inherit;
                  font-weight: inherit;
                  letter-spacing: inherit;
                  text-align: inherit;
                  pointer-events: none;
                }
                .logo-glitch::before {
                  left: -2px;
                  top: 1px;
                  color: #FF006E;
                  opacity: 0.15;
                  clip-path: polygon(0 0, 100% 0, 100% 45%, 0 45%);
                }
                .logo-glitch::after {
                  left: 2px;
                  top: -1px;
                  color: #00F0FF;
                  opacity: 0.1;
                  clip-path: polygon(0 55%, 100% 55%, 100% 100%, 0 100%);
                }
                @media (prefers-color-scheme: dark) {
                  .logo-glow {
                    text-shadow:
                      0 0 20px rgba(133, 255, 137, 0.5),
                      0 0 40px rgba(133, 255, 137, 0.25),
                      0 0 80px rgba(133, 255, 137, 0.1);
                  }
                }
              `}</style>

              {/* Corner label — visible from 'status' onward */}
              {atOrAfter(phase, "status") && (
                <motion.span
                  className="fixed top-5 left-6 text-[9px] tracking-[3px] text-text-muted uppercase font-body"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  SYS_VCEEZY_V2
                </motion.span>
              )}

              {/* Logo — visible from 'logo' onward */}
              {atOrAfter(phase, "logo") && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0, 1, 0.5, 1] }}
                  transition={{ duration: 0.4 }}
                >
                  <span
                    className="font-display text-accent logo-glitch logo-glow"
                    style={{ fontSize: "clamp(36px, 8vw, 72px)" }}
                    data-text="VCEEZY"
                  >
                    VCEEZY
                  </span>
                </motion.div>
              )}

              {/* Subtitle — visible from 'subtitle' onward */}
              {atOrAfter(phase, "subtitle") && (
                <motion.p
                  className="text-[11px] tracking-[5px] text-text-muted uppercase font-body mt-4 mb-12"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  where music lives
                </motion.p>
              )}

              {/* Enter button — visible from 'enter' onward */}
              {atOrAfter(phase, "enter") && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <TerminalButton onClick={handleEnter}>Enter →</TerminalButton>
                </motion.div>
              )}

              {/* Bottom panels — visible from 'panels' onward */}
              {atOrAfter(phase, "panels") && (
                <motion.div
                  className="fixed bottom-0 left-0 right-0"
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-px border-t border-border">
                    {/* Left panel — System Log */}
                    <div className="bg-bg p-4 border-border">
                      <div className="text-[10px] font-body text-text-muted uppercase tracking-[2px] mb-2">
                        › SYSTEM LOG
                      </div>
                      {systemLogRows.map(({ key, value }) => (
                        <div key={key} className="flex gap-2 text-[10px] font-body">
                          <span className="text-text-muted w-16 shrink-0">{key}:</span>
                          <span className="text-text-secondary">{value}</span>
                        </div>
                      ))}
                    </div>

                    {/* Right panel — About Project */}
                    <div className="bg-bg p-4 border-t md:border-t-0 md:border-l border-border">
                      <div className="text-[10px] font-body text-text-muted uppercase tracking-[2px] mb-2">
                        › ABOUT PROJECT
                      </div>
                      <p className="text-[10px] text-text-muted leading-relaxed font-body">
                        VCEEZY is not just music—it&apos;s a living, breathing digital
                        organism. Founded in 2021 as the first music NFT community on Hedera,
                        VCEEZY pushes the boundaries of what a music experience can be.
                        From 111 genesis pieces to LOST TAPES—the first dynamic Web3 music
                        experience—every release evolves the ecosystem.
                      </p>
                    </div>
                  </div>

                  {/* Status bar */}
                  {atOrAfter(phase, "status") && (
                    <motion.div
                      className="bg-bg border-t border-border px-4 py-2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      <StatusText cursor>› initializing audio streams</StatusText>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* Status bar when panels not yet visible */}
              {!atOrAfter(phase, "panels") && atOrAfter(phase, "status") && (
                <motion.div
                  className="fixed bottom-0 left-0 right-0 bg-bg border-t border-border px-4 py-2"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <StatusText cursor>› initializing audio streams</StatusText>
                </motion.div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </BootSequence>
  );
}
