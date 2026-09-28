"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BackForward,
  MAC_FONT,
  PathBar,
  StatusBar,
  TrafficLights,
  WINDOW_COLORS,
  WINDOW_SHADOW,
  WindowHighlight,
} from "./FinderChrome";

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
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) setPos({ x: 0, y: 0 });
  }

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
                : "w-[90vw] max-w-4xl max-h-[85vh] rounded-xl"
            }`}
            onMouseDown={onMouseDown}
            onClick={(e) => e.stopPropagation()}
            style={{
              background: isMobile ? "var(--color-bg)" : WINDOW_COLORS.content,
              boxShadow: isMobile ? "none" : WINDOW_SHADOW,
              // Drag offset uses `translate` so it composes with the motion transform
              translate: isMobile ? undefined : `${pos.x}px ${pos.y}px`,
            }}
            initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {!isMobile && <WindowHighlight />}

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

            {/* Title bar — desktop (Finder-style unified toolbar) */}
            {!isMobile && (
              <div
                className="flex items-center h-[52px] pl-[18px] pr-4 gap-3 shrink-0 select-none"
                style={{ borderBottom: `1px solid ${WINDOW_COLORS.separator}`, fontFamily: MAC_FONT }}
                onPointerDown={handleTitlePointerDown}
              >
                <TrafficLights onClose={onClose} onMinimize={onMinimize} className="mr-2" />
                <BackForward canGoBack canGoForward={false} onBack={onBack || onClose} />
                <h1 className="text-[15px] font-semibold text-white/90 truncate pointer-events-none">{title}</h1>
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

            {/* Path bar + status bar (desktop only) */}
            {!isMobile && (
              <div className="shrink-0 select-none" style={{ fontFamily: MAC_FONT }}>
                <PathBar segments={["Vceezy", title]} />
                <StatusBar text="1.74 TB available" />
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
