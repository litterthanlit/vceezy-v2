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
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const dragStart = useRef({ x: 0, y: 0 });

  // Reset position when window opens
  useEffect(() => {
    if (isOpen) { setPosition({ x: 0, y: 0 }); setDragOffset({ x: 0, y: 0 }); }
  }, [isOpen]);

  const handleTitlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
    if (onMouseDown) onMouseDown();

    const onMove = (ev: PointerEvent) => {
      const nx = ev.clientX - dragStart.current.x;
      const ny = ev.clientY - dragStart.current.y;
      setDragOffset({ x: nx, y: ny });
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const nx = ev.clientX - dragStart.current.x;
      const ny = ev.clientY - dragStart.current.y;
      setPosition({ x: nx, y: ny });
      setDragOffset({ x: nx, y: ny });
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
              className="relative w-[90vw] max-w-4xl max-h-[85vh] rounded-xl overflow-hidden flex flex-col pointer-events-auto"
              onMouseDown={onMouseDown}
              style={{
                background: "var(--color-bg)",
                boxShadow: "0 8px 40px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.03)",
                transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)`,
              }}
              initial={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
              animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
              exit={{ scale: 0.95, opacity: 0, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
            >
              {/* Title bar — drag to move window */}
              <div
                className="flex items-center h-10 px-3 shrink-0 border-b border-black/[0.04] cursor-grab active:cursor-grabbing"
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

    </>
  );
}
