"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface MacOSWindowProps {
  title: string;
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void;
  style?: React.CSSProperties;
  onMouseDown?: () => void;
}

export default function MacOSWindow({ title, children, isOpen, onClose, onBack, style, onMouseDown }: MacOSWindowProps) {
  const [minimized, setMinimized] = useState(false);

  // Reset minimized state when window opens
  useEffect(() => {
    if (isOpen) setMinimized(false);
  }, [isOpen]);

  // Escape key closes the window
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  return (
    <>
      <AnimatePresence>
        {isOpen && !minimized && (
          <motion.div
            className="fixed inset-0 flex items-center justify-center pointer-events-none"
            style={{ zIndex: style?.zIndex ?? 9999, ...style }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {/* Window */}
            <motion.div
              layoutId={`window-${title}`}
              className="relative w-[90vw] max-w-4xl max-h-[85vh] rounded-xl overflow-hidden flex flex-col pointer-events-auto"
              onMouseDown={onMouseDown}
              style={{
                background: "var(--color-bg)",
                boxShadow: "0 8px 40px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.03)",
              }}
              initial={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
              animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
              exit={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
            >
              {/* Title bar */}
              <div
                className="flex items-center h-10 px-3 shrink-0 border-b border-black/[0.04]"
                style={{ background: "rgba(255,255,255,0.8)", backdropFilter: "blur(20px)" }}
              >
                {/* Traffic lights */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={onClose}
                    className="w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 transition-all cursor-pointer"
                    aria-label="Close window"
                  />
                  <button
                    onClick={() => setMinimized(true)}
                    className="w-3 h-3 rounded-full bg-[#FEBC2E] hover:brightness-110 transition-all cursor-pointer"
                    aria-label="Minimize window"
                  />
                  <div className="w-3 h-3 rounded-full bg-[#28C840] cursor-default" />
                </div>

                {/* Back button */}
                <button
                  onClick={onBack || onClose}
                  className="flex items-center gap-1 ml-3 px-2 py-0.5 rounded text-[12px] text-[--color-text-muted] hover:text-[--color-text-secondary] hover:bg-black/[0.04] transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M7.5 2.5L4 6l3.5 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Back
                </button>

                {/* Window title */}
                <span className="absolute left-0 right-0 text-center text-[13px] text-[--color-text-secondary] font-medium pointer-events-none">
                  {title}
                </span>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto px-12 py-10">
                {children}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Minimized bar at bottom of screen */}
      <AnimatePresence>
        {isOpen && minimized && (
          <motion.button
            layoutId={`window-${title}`}
            className="fixed bottom-4 left-1/2 z-[9999] flex items-center gap-2.5 px-4 py-2 rounded-full border border-black/[0.06] cursor-pointer"
            style={{
              translateX: "-50%",
              background: "rgba(255,255,255,0.92)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              boxShadow: "0 4px 20px rgba(0,0,0,0.10)",
            }}
            onClick={() => setMinimized(false)}
            initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            aria-label={`Restore ${title}`}
          >
            {/* Traffic light dots (decorative) */}
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-[#FF5F57]" />
              <div className="w-2 h-2 rounded-full bg-[#FEBC2E]" />
              <div className="w-2 h-2 rounded-full bg-[#28C840]" />
            </div>
            <span className="text-[13px] font-medium text-[--color-text-primary]">{title}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
