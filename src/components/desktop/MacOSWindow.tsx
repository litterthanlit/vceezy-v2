"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface MacOSWindowProps {
  title: string;
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void;
  style?: React.CSSProperties;
  onMouseDown?: () => void;
  minimized?: boolean;
  onMinimize?: () => void;
}

export default function MacOSWindow({ title, children, isOpen, onClose, onBack, style, onMouseDown, minimized, onMinimize }: MacOSWindowProps) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [isMobile, setIsMobile] = useState(false);
  const dragRef = useRef({ startX: 0, startY: 0, origX: 0, origY: 0 });

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Reset position when window opens
  useEffect(() => {
    if (isOpen) setPos({ x: 0, y: 0 });
  }, [isOpen]);

  const handleTitlePointerDown = (e: React.PointerEvent) => {
    if (isMobile) return; // no drag on mobile
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    if (onMouseDown) onMouseDown();
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };

    const onMove = (ev: PointerEvent) => {
      setPos({
        x: dragRef.current.origX + (ev.clientX - dragRef.current.startX),
        y: dragRef.current.origY + (ev.clientY - dragRef.current.startY),
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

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
      {isOpen && !minimized && (
        <motion.div
          className="fixed inset-0 flex items-center justify-center"
          style={{ zIndex: style?.zIndex ?? 9999, ...style }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className={`relative overflow-hidden flex flex-col pointer-events-auto ${
              isMobile
                ? "w-full h-full"
                : "w-[90vw] max-w-4xl max-h-[85vh] rounded-[14px]"
            }`}
            onMouseDown={onMouseDown}
            onClick={(e) => e.stopPropagation()}
            style={{
              background: isMobile ? "var(--color-bg)" : "rgba(25, 25, 25, 0.88)",
              backdropFilter: isMobile ? "none" : "blur(24px) saturate(1.2)",
              WebkitBackdropFilter: isMobile ? "none" : "blur(24px) saturate(1.2)",
              boxShadow: isMobile ? "none" : "0 8px 32px rgba(0,0,0,0.35), inset 0 0.5px 0 rgba(255,255,255,0.15)",
              border: isMobile ? "none" : "1px solid rgba(255,255,255,0.12)",
              x: isMobile ? 0 : pos.x,
              y: isMobile ? 0 : pos.y,
            }}
            initial={isMobile ? { opacity: 0, y: 20 } : { scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            animate={isMobile ? { opacity: 1, y: 0 } : { scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={isMobile ? { opacity: 0, y: 20 } : { scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            {/* Title bar — mobile */}
            {isMobile && (
              <div
                className="flex items-center h-12 px-4 shrink-0 select-none border-b border-black/[0.04]"
                style={{ background: "rgba(255,255,255,0.8)", backdropFilter: "blur(20px)" }}
              >
                <button onClick={onClose} className="w-4 h-4 rounded-full bg-[#FF5F57] cursor-pointer" aria-label="Close" />
                <button
                  onClick={onBack || onClose}
                  className="flex items-center gap-1 ml-3 px-2 py-1 text-[14px] text-[--color-text-muted] hover:text-[--color-text-secondary] rounded transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M7.5 2.5L4 6l3.5 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Back
                </button>
                <span className="absolute left-0 right-0 text-center text-[14px] font-medium text-[--color-text-primary] pointer-events-none">{title}</span>
              </div>
            )}

            {/* Title bar — desktop (Finder-style) */}
            {!isMobile && (
              <div
                className="shrink-0 select-none cursor-grab active:cursor-grabbing"
                style={{
                  background: "rgba(255,255,255,0.02)",
                  borderBottom: "1px solid rgba(255,255,255,0.12)",
                }}
                onPointerDown={handleTitlePointerDown}
              >
                <div className="flex items-center h-[48px] px-5">
                  {/* Traffic lights */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={onClose} className="w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 cursor-pointer" aria-label="Close" />
                    <button onClick={onMinimize} className="w-3 h-3 rounded-full bg-[#FEBC2E] hover:brightness-110 cursor-pointer" aria-label="Minimize" />
                    <div className="w-3 h-3 rounded-full bg-[#28C840] cursor-default" />
                  </div>

                  {/* Back/Forward chevrons */}
                  <div className="flex items-center gap-3 ml-6 shrink-0">
                    <button onClick={onBack || onClose} className="text-white/40 hover:text-white/70 transition-colors cursor-pointer">
                      <svg width="10" height="16" viewBox="0 0 10 16" fill="none">
                        <path d="M8 2L2 8l6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                    <span className="text-white/20 cursor-default">
                      <svg width="10" height="16" viewBox="0 0 10 16" fill="none">
                        <path d="M2 2l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </div>

                  {/* Title */}
                  <span className="ml-4 text-[16px] text-white font-semibold pointer-events-none">{title}</span>

                  <div className="flex-1" />

                  {/* Search (decorative) */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <circle cx="5" cy="5" r="3.5" stroke="white" strokeOpacity="0.35" strokeWidth="1.2" />
                      <path d="M7.5 7.5l2.5 2.5" stroke="white" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                    <span className="text-[14px] text-white/35">Search</span>
                  </div>
                </div>

                {/* Back/Forward label */}
                <div className="flex items-center h-[18px] px-5 pb-1">
                  <div className="ml-[56px] text-[10px] text-white/20 tracking-wide">Back/Forward</div>
                </div>
              </div>
            )}

            {/* Content */}
            <div
              className={`flex-1 overflow-y-auto ${isMobile ? "px-4 py-6" : "px-12 py-10"}`}
              style={isMobile ? undefined : {
                "--color-text-primary": "rgba(255,255,255,0.9)",
                "--color-text-secondary": "rgba(255,255,255,0.55)",
                "--color-text-muted": "rgba(255,255,255,0.3)",
                "--color-border": "rgba(255,255,255,0.08)",
                "--color-surface": "rgba(255,255,255,0.05)",
                "--color-accent": "rgba(255,255,255,0.9)",
                "--color-accent-soft": "rgba(255,255,255,0.06)",
                "--shadow-card": "0 1px 3px rgba(0,0,0,0.2)",
                "--shadow-hover": "0 4px 16px rgba(0,0,0,0.3)",
                color: "rgba(255,255,255,0.9)",
              } as React.CSSProperties}
            >
              {children}
            </div>

            {/* Bottom bar (desktop only) */}
            {!isMobile && (
              <div
                className="flex items-center justify-between h-8 px-5 text-[11px] text-white/30 shrink-0"
                style={{
                  background: "rgba(0,0,0,0.12)",
                  borderTop: "1px solid rgba(255,255,255,0.12)",
                }}
              >
                <div className="flex items-center gap-1">
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                    <circle cx="5" cy="5" r="3.5" fill="#0A84FF" fillOpacity="0.6" />
                  </svg>
                  <span>iCloud Drive</span>
                  <span className="text-white/15">&gt;</span>
                  <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
                    <rect x="1" y="2" width="8" height="6" rx="1" fill="white" fillOpacity="0.25" />
                  </svg>
                  <span>{title}</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                    <rect width="3" height="3" rx="0.5" fill="white" fillOpacity="0.25" />
                    <rect x="4" y="0" width="3" height="3" rx="0.5" fill="white" fillOpacity="0.25" />
                    <rect x="0" y="4" width="3" height="3" rx="0.5" fill="white" fillOpacity="0.25" />
                    <rect x="4" y="4" width="3" height="3" rx="0.5" fill="white" fillOpacity="0.25" />
                  </svg>
                  <div className="w-16 h-1 rounded-full bg-white/10 relative">
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#0A84FF]" />
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
