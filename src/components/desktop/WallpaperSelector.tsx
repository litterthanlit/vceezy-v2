"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

export type WallpaperKey = "default" | "gradient" | "dark-mesh" | "vceezy" | "catalina";

export interface Wallpaper {
  key: WallpaperKey;
  label: string;
  preview: string; // CSS background string
  background: string; // Full CSS applied to desktop
  isDark?: boolean; // true if wallpaper is dark — icons should use white text
}

export const WALLPAPERS: Wallpaper[] = [
  {
    key: "default",
    label: "Default",
    preview: "linear-gradient(135deg, #FCFCFC 0%, #F5F5F5 100%)",
    background: "#FCFCFC",
  },
  {
    key: "gradient",
    label: "Warm Gradient",
    preview: "linear-gradient(135deg, #FFF8F0 0%, #FFE8D6 50%, #FFF0E8 100%)",
    background: "linear-gradient(135deg, #FFF8F0 0%, #FFE8D6 50%, #FFF0E8 100%)",
  },
  {
    key: "dark-mesh",
    label: "Dark Mesh",
    preview: "linear-gradient(135deg, #0A0E1A 0%, #1A1040 50%, #0D1B2A 100%)",
    background: "linear-gradient(135deg, #0A0E1A 0%, #1A1040 50%, #0D1B2A 100%)",
    isDark: true,
  },
  {
    key: "vceezy",
    label: "VCEEZY",
    preview: "linear-gradient(135deg, #F8F8F8 0%, #EFEFEF 100%)",
    background: "#F8F8F8",
  },
  {
    key: "catalina",
    label: "Catalina",
    preview: "linear-gradient(160deg, #1A2980 0%, #26D0CE 100%)",
    background: "linear-gradient(160deg, #1A2980 0%, #26D0CE 100%)",
    isDark: true,
  },
];

export const WALLPAPER_STORAGE_KEY = "vceezy-wallpaper";

interface WallpaperSelectorProps {
  current: WallpaperKey;
  onSelect: (key: WallpaperKey) => void;
  onClose: () => void;
}

export default function WallpaperSelector({ current, onSelect, onClose }: WallpaperSelectorProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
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
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[99997] flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
    >
      <motion.div
        ref={ref}
        className="rounded-2xl border border-black/[0.06] p-6 w-[480px]"
        style={{
          background: "rgba(255,255,255,0.95)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          boxShadow: "0 8px 40px rgba(0,0,0,0.10)",
        }}
        initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={{ opacity: 0, y: 20, filter: "blur(4px)" }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[15px] font-medium text-[--color-text-primary]">Change Wallpaper</h2>
          <button
            onClick={onClose}
            className="w-6 h-6 rounded-full bg-black/[0.04] hover:bg-black/[0.08] flex items-center justify-center transition-colors text-[--color-text-muted]"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-5 gap-3">
          {WALLPAPERS.map((wp, i) => (
            <motion.button
              key={wp.key}
              onClick={() => {
                onSelect(wp.key);
                onClose();
              }}
              className="flex flex-col items-center gap-2 group"
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ type: "spring", stiffness: 100, damping: 30, delay: i * 0.08 }}
              whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            >
              <div
                className={`w-full aspect-video rounded-lg border-2 transition-all ${
                  current === wp.key
                    ? "border-[#0066FF] shadow-[0_0_0_2px_rgba(0,102,255,0.15)]"
                    : "border-transparent hover:border-black/20"
                }`}
                style={{ background: wp.preview }}
              />
              <span className={`text-[11px] leading-tight text-center ${
                current === wp.key ? "text-[#0066FF] font-medium" : "text-[--color-text-muted]"
              }`}>
                {wp.label}
              </span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
