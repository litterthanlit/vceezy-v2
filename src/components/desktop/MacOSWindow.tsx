"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface MacOSWindowProps {
  title: string;
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void;
}

export default function MacOSWindow({ title, children, isOpen, onClose, onBack }: MacOSWindowProps) {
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
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Transparent backdrop — click to close, no blur/darken */}
          <motion.div
            className="absolute inset-0"
            onClick={onClose}
          />

          {/* Window */}
          <motion.div
            className="relative w-[90vw] max-w-4xl max-h-[85vh] rounded-xl overflow-hidden flex flex-col"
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
                <div className="w-3 h-3 rounded-full bg-[#FEBC2E] cursor-default" />
                <div className="w-3 h-3 rounded-full bg-[#28C840] cursor-default" />
              </div>

              {/* Back button — goes to Finder if onBack provided, otherwise closes */}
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
  );
}
