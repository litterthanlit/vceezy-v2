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
  const dragRef = useRef({ startX: 0, startY: 0, origX: 0, origY: 0 });

  // Reset position when window opens
  useEffect(() => {
    if (isOpen) setPos({ x: 0, y: 0 });
  }, [isOpen]);

  const handleTitlePointerDown = (e: React.PointerEvent) => {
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
          className="fixed inset-0 flex items-center justify-center pointer-events-none"
          style={{ zIndex: style?.zIndex ?? 9999, ...style }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Window — use x/y for drag so framer-motion doesn't conflict */}
          <motion.div
            className="relative w-[90vw] max-w-4xl max-h-[85vh] rounded-xl overflow-hidden flex flex-col pointer-events-auto"
            onMouseDown={onMouseDown}
            style={{
              background: "var(--color-bg)",
              boxShadow: "0 8px 40px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.03)",
              x: pos.x,
              y: pos.y,
            }}
            initial={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            {/* Title bar — drag to move window */}
            <div
              className="flex items-center h-10 px-3 shrink-0 border-b border-black/[0.04] cursor-grab active:cursor-grabbing select-none"
              style={{ background: "rgba(255,255,255,0.8)", backdropFilter: "blur(20px)" }}
              onPointerDown={handleTitlePointerDown}
            >
              {/* Traffic lights */}
              <div className="flex items-center gap-2">
                <button
                  onClick={onClose}
                  className="w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 transition-all cursor-pointer"
                  aria-label="Close window"
                />
                <button
                  onClick={onMinimize}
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
  );
}
