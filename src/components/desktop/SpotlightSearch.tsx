"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface SpotlightItem {
  id: string;
  label: string;
  category: string;
}

interface SpotlightSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenApp: (id: string) => void;
  desktopItems: Array<{ id: string; label: string }>;
  appTitles: Record<string, string>;
}

export default function SpotlightSearch({
  isOpen,
  onClose,
  onOpenApp,
  desktopItems,
  appTitles,
}: SpotlightSearchProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Build full item list from desktopItems + appTitles
  const allItems: SpotlightItem[] = [
    ...desktopItems.map((item) => ({
      id: item.id,
      label: item.label,
      category: "Desktop",
    })),
    ...Object.entries(appTitles)
      .filter(([id]) => !desktopItems.find((d) => d.id === id))
      .map(([id, label]) => ({
        id,
        label,
        category: "Apps",
      })),
  ];

  const filtered = query.trim()
    ? allItems.filter(
        (item) =>
          item.label.toLowerCase().includes(query.toLowerCase()) ||
          item.id.toLowerCase().includes(query.toLowerCase())
      )
    : allItems;

  const handleSelect = useCallback(
    (item: SpotlightItem) => {
      onOpenApp(item.id);
      onClose();
      setQuery("");
    },
    [onOpenApp, onClose]
  );

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setSelected(0);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [isOpen]);

  useEffect(() => {
    setSelected(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        setQuery("");
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelected((s) => Math.min(s + 1, filtered.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelected((s) => Math.max(s - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filtered[selected]) handleSelect(filtered[selected]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, filtered, selected, handleSelect, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-[99995] bg-black/[0.15]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => {
              onClose();
              setQuery("");
            }}
          />

          {/* Panel */}
          <motion.div
            className="fixed z-[99995] left-1/2 top-[18%] w-[560px] rounded-2xl overflow-hidden"
            style={{
              translateX: "-50%",
              background: "rgba(255,255,255,0.92)",
              backdropFilter: "blur(30px)",
              WebkitBackdropFilter: "blur(30px)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.15), 0 0 0 0.5px rgba(0,0,0,0.08)",
            }}
            initial={{ opacity: 0, y: -20, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -20, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {/* Search input */}
            <div className="flex items-center gap-3 px-4 h-[54px] border-b border-black/[0.04]">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="text-[--color-text-muted] shrink-0"
              >
                <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M11 11l2.5 2.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Spotlight Search"
                className="flex-1 bg-transparent text-[15px] text-[--color-text-primary] placeholder-[--color-text-muted] outline-none"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="w-5 h-5 rounded-full bg-black/[0.08] flex items-center justify-center text-[--color-text-muted] hover:bg-black/[0.12] transition-colors"
                >
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                    <path
                      d="M1 1l6 6M7 1L1 7"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              )}
              <kbd className="text-[11px] text-[--color-text-muted] border border-black/[0.10] rounded px-1.5 py-0.5 font-mono shrink-0">
                esc
              </kbd>
            </div>

            {/* Results */}
            {filtered.length > 0 && (
              <div className="py-1 max-h-[360px] overflow-y-auto">
                {filtered.map((item, i) => (
                  <button
                    key={item.id}
                    onMouseEnter={() => setSelected(i)}
                    onClick={() => handleSelect(item)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                      selected === i
                        ? "bg-[#0066FF] text-white"
                        : "hover:bg-black/[0.03] text-[--color-text-primary]"
                    }`}
                  >
                    {/* Icon */}
                    <div
                      className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                        selected === i ? "bg-white/20" : "bg-black/[0.04]"
                      }`}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 14 14"
                        fill="none"
                        className={selected === i ? "text-white" : "text-[--color-text-muted]"}
                      >
                        <rect
                          x="1"
                          y="1"
                          width="12"
                          height="12"
                          rx="2"
                          stroke="currentColor"
                          strokeWidth="1.2"
                        />
                        <path
                          d="M4 5h6M4 7.5h4"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="text-[13px] font-medium">{item.label}</span>
                    </div>

                    <span
                      className={`text-[11px] shrink-0 ${
                        selected === i ? "text-white/60" : "text-[--color-text-muted]"
                      }`}
                    >
                      {item.category}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {filtered.length === 0 && query.trim() && (
              <div className="px-4 py-8 text-center">
                <p className="text-[13px] text-[--color-text-muted]">
                  No results for &ldquo;{query}&rdquo;
                </p>
              </div>
            )}

            {/* Footer hint */}
            <div className="flex items-center gap-3 px-4 py-2 border-t border-black/[0.04]">
              <div className="flex items-center gap-1 text-[11px] text-[--color-text-muted]">
                <kbd className="border border-black/[0.10] rounded px-1 py-0.5 font-mono text-[10px]">
                  ↑↓
                </kbd>
                <span>navigate</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-[--color-text-muted]">
                <kbd className="border border-black/[0.10] rounded px-1 py-0.5 font-mono text-[10px]">
                  ↵
                </kbd>
                <span>open</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
