"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

export interface ContextMenuItem {
  label?: string;
  action?: () => void;
  separator?: boolean;
  disabled?: boolean;
}

interface DesktopContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

export default function DesktopContextMenu({ x, y, items, onClose }: DesktopContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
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
  }, [onClose]);

  // Clamp so menu doesn't go off screen
  const menuWidth = 200;
  const menuHeight = items.length * 28 + 8;
  const clampedX = typeof window !== "undefined"
    ? Math.min(x, window.innerWidth - menuWidth - 8)
    : x;
  const clampedY = typeof window !== "undefined"
    ? Math.min(y, window.innerHeight - menuHeight - 8)
    : y;

  return (
    <motion.div
      ref={ref}
      className="fixed z-[99998] min-w-[200px] rounded-lg border border-black/[0.06] overflow-hidden py-1"
      style={{
        left: clampedX,
        top: clampedY,
        background: "rgba(255,255,255,0.95)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        boxShadow: "0 4px 20px rgba(0,0,0,0.10), 0 0 0 0.5px rgba(0,0,0,0.06)",
      }}
      initial={{ opacity: 0, y: -4, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -4, filter: "blur(4px)" }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
    >
      {items.map((item, i) => {
        if (item.separator) {
          return <div key={i} className="h-px bg-black/[0.06] my-1" />;
        }
        return (
          <button
            key={i}
            onClick={() => {
              if (!item.disabled && item.action) {
                item.action();
              }
              onClose();
            }}
            disabled={item.disabled}
            className={`w-full flex items-center px-3 py-1.5 text-[13px] text-left transition-colors ${
              item.disabled
                ? "text-[--color-text-muted] cursor-default"
                : "text-[--color-text-primary] hover:bg-[#0066FF] hover:text-white cursor-default"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </motion.div>
  );
}
