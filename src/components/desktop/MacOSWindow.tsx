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
                : "w-[90vw] max-w-4xl max-h-[85vh] rounded-2xl"
            }`}
            onMouseDown={onMouseDown}
            onClick={(e) => e.stopPropagation()}
            style={{
              background: isMobile ? "var(--color-bg)" : "rgba(25, 25, 25, 0.88)",
              backdropFilter: isMobile ? "none" : "blur(24px) saturate(1.2)",
              WebkitBackdropFilter: isMobile ? "none" : "blur(24px) saturate(1.2)",
              boxShadow: isMobile ? "none" : "0 8px 32px rgba(0,0,0,0.35), 0 0 0 0.5px rgba(255,255,255,0.06)",
              border: isMobile ? "none" : "1px solid rgba(255,255,255,0.06)",
              x: isMobile ? 0 : pos.x,
              y: isMobile ? 0 : pos.y,
            }}
            initial={isMobile ? { opacity: 0, y: 20 } : { scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            animate={isMobile ? { opacity: 1, y: 0 } : { scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={isMobile ? { opacity: 0, y: 20 } : { scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            {/* Title bar */}
            <div
              className={`flex items-center shrink-0 select-none ${
                isMobile ? "h-12 px-4 border-b border-black/[0.04]" : "h-10 px-3 cursor-grab active:cursor-grabbing border-b border-white/[0.08]"
              }`}
              style={{
                background: isMobile ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.04)",
                backdropFilter: isMobile ? "blur(20px)" : "none",
              }}
              onPointerDown={handleTitlePointerDown}
            >
              {/* Traffic lights */}
              <div className="flex items-center gap-2">
                <button
                  onClick={onClose}
                  className={`rounded-full bg-[#FF5F57] hover:brightness-110 transition-all cursor-pointer ${
                    isMobile ? "w-4 h-4" : "w-3 h-3"
                  }`}
                  aria-label="Close window"
                />
                {!isMobile && (
                  <>
                    <button
                      onClick={onMinimize}
                      className="w-3 h-3 rounded-full bg-[#FEBC2E] hover:brightness-110 transition-all cursor-pointer"
                      aria-label="Minimize window"
                    />
                    <div className="w-3 h-3 rounded-full bg-[#28C840] cursor-default" />
                  </>
                )}
              </div>

              {/* Back button */}
              <button
                onClick={onBack || onClose}
                className={`flex items-center gap-1 ml-3 rounded transition-colors ${
                  isMobile
                    ? "px-2 py-1 text-[14px] text-[--color-text-muted] hover:text-[--color-text-secondary] hover:bg-black/[0.04]"
                    : "px-2 py-0.5 text-[12px] text-white/40 hover:text-white/70 hover:bg-white/[0.06]"
                }`}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M7.5 2.5L4 6l3.5 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back
              </button>

              {/* Window title */}
              <span className={`absolute left-0 right-0 text-center font-medium pointer-events-none ${
                isMobile ? "text-[14px] text-[--color-text-primary]" : "text-[13px] text-white/60"
              }`}>
                {title}
              </span>
            </div>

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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
