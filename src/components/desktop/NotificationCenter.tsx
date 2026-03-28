"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Notification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
}

const NOTIFICATIONS: Notification[] = [
  {
    id: "welcome",
    title: "Welcome to VCEEZY",
    description: "Explore the universe of sound. Connect your wallet to get started.",
    timestamp: "just now",
  },
  {
    id: "lost-tapes-preview",
    title: "Lost Tapes Preview Available",
    description: "A new preview of the Lost Tapes collection is ready to explore.",
    timestamp: "2 hours ago",
  },
  {
    id: "v2-minted",
    title: "V2 Collection: 500/500 Minted",
    description: "The V2 collection has been fully minted. Check secondary markets.",
    timestamp: "1 day ago",
  },
  {
    id: "hip920",
    title: "HIP-920 Standard Published",
    description: "The Hedera token standard powering VCEEZY is now officially published.",
    timestamp: "2 weeks ago",
  },
];

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationCenter({ isOpen, onClose }: NotificationCenterProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", handleDown);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("mousedown", handleDown);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={ref}
          className="fixed top-[48px] right-3 z-[99996] w-[320px] rounded-2xl border border-black/[0.06] overflow-hidden"
          style={{
            background: "rgba(255,255,255,0.92)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            boxShadow: "0 8px 40px rgba(0,0,0,0.10)",
          }}
          initial={{ opacity: 0, x: 20, filter: "blur(4px)" }}
          animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, x: 20, filter: "blur(4px)" }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-black/[0.04]">
            <span className="text-[13px] font-medium text-[--color-text-primary]">
              Notification Center
            </span>
            <button
              onClick={onClose}
              className="text-[--color-text-muted] hover:text-[--color-text-secondary] transition-colors text-[11px]"
            >
              Close
            </button>
          </div>

          {/* Notifications */}
          <div className="py-2 max-h-[400px] overflow-y-auto">
            {NOTIFICATIONS.map((n, i) => (
              <motion.div
                key={n.id}
                className="px-4 py-3 hover:bg-black/[0.02] transition-colors border-b border-black/[0.03] last:border-0"
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-[--color-text-primary] leading-snug">
                      {n.title}
                    </p>
                    <p className="text-[12px] text-[--color-text-secondary] leading-relaxed mt-0.5">
                      {n.description}
                    </p>
                  </div>
                  {/* Unread dot for first item */}
                  {i === 0 && (
                    <div className="w-2 h-2 rounded-full bg-[#0066FF] shrink-0 mt-1" />
                  )}
                </div>
                <p className="text-[11px] text-[--color-text-muted] mt-1.5">{n.timestamp}</p>
              </motion.div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-black/[0.04]">
            <button className="text-[12px] text-[--color-text-muted] hover:text-[--color-text-secondary] transition-colors">
              Clear All
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
