"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import ThemeToggle from "@/components/layout/ThemeToggle";
import VceezyLogo from "@/components/layout/VceezyLogo";
import ConnectButton from "@/components/wallet/ConnectButton";
import NotificationCenter from "./NotificationCenter";

interface MenuBarProps {
  onOpenApp: (id: string) => void;
  activeApp: string | null;
  onCloseApp: (id?: string) => void;
  onOpenSpotlight?: () => void;
  onChangeWallpaper?: () => void;
}

interface MenuDropdownProps {
  label: string;
  items: { label?: string; shortcut?: string; action?: () => void; separator?: boolean; href?: string; disabled?: boolean }[];
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

function MenuDropdown({ label, items, isOpen, onToggle, onClose }: MenuDropdownProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [isOpen, onClose]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={onToggle}
        className={`px-2.5 py-0.5 rounded text-[13px] transition-colors ${
          isOpen ? "bg-black/[0.08]" : "hover:bg-black/[0.04]"
        }`}
      >
        {label}
      </button>

      {isOpen && (
        <motion.div
          className="absolute top-full left-0 mt-0.5 min-w-[200px] rounded-lg border border-black/[0.06] overflow-hidden"
          style={{
            background: "rgba(255,255,255,0.95)",
            backdropFilter: "blur(20px)",
            boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          }}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        >
          {items.map((item, i) => {
            if (item.separator) {
              return <div key={i} className="h-px bg-black/[0.06] my-1" />;
            }

            if (item.href) {
              return (
                <Link
                  key={i}
                  href={item.href}
                  onClick={onClose}
                  className="flex items-center justify-between px-3 py-1.5 text-[13px] text-[--color-text-primary] hover:bg-[#0066FF] hover:text-white transition-colors"
                >
                  <span>{item.label}</span>
                  {item.shortcut && (
                    <span className="text-[11px] text-[--color-text-muted] ml-4">{item.shortcut}</span>
                  )}
                </Link>
              );
            }

            return (
              <button
                key={i}
                onClick={() => {
                  if (item.action) item.action();
                  onClose();
                }}
                disabled={item.disabled}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-[13px] text-left transition-colors ${
                  item.disabled
                    ? "text-[--color-text-muted] cursor-default"
                    : "text-[--color-text-primary] hover:bg-[#0066FF] hover:text-white"
                }`}
              >
                <span>{item.label}</span>
                {item.shortcut && (
                  <span className={`text-[11px] ml-4 ${item.disabled ? "text-[--color-text-muted]" : "text-[--color-text-muted]"}`}>
                    {item.shortcut}
                  </span>
                )}
              </button>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}

function Clock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
          timeZone: "America/Los_Angeles",
        })
      );
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);

  return <span className="text-[13px] text-[--color-text-secondary]">{time} LA</span>;
}

export default function MacOSMenuBar({ onOpenApp, activeApp, onCloseApp, onOpenSpotlight, onChangeWallpaper }: MenuBarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);

  const toggleMenu = (name: string) => {
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  const closeMenu = () => setOpenMenu(null);

  const fileItems = [
    { label: "Open Collection", shortcut: "\u2318O", href: "/collection" },
    { label: "Open Player", shortcut: "\u2318P", href: "/player" },
    { separator: true },
    { label: "Close Window", shortcut: "\u2318W", action: onCloseApp, disabled: !activeApp },
  ];

  const editItems = [
    { label: "Undo", shortcut: "\u2318Z", disabled: true },
    { label: "Redo", shortcut: "\u21E7\u2318Z", disabled: true },
    { separator: true },
    { label: "Cut", shortcut: "\u2318X", disabled: true },
    { label: "Copy", shortcut: "\u2318C", disabled: true },
    { label: "Paste", shortcut: "\u2318V", disabled: true },
  ];

  const viewItems = [
    { label: "Collection", action: () => onOpenApp("collection") },
    { label: "History", action: () => onOpenApp("history") },
    { label: "Lost Tapes", action: () => onOpenApp("lost-tapes") },
    { label: "The Liftoff", action: () => onOpenApp("liftoff") },
    { separator: true },
    { label: "About Vcente!", action: () => onOpenApp("about") },
    { label: "Team", action: () => onOpenApp("team") },
    { label: "Collaborators", action: () => onOpenApp("collaborators") },
  ];

  const helpItems = [
    { label: "About VCEEZY", action: () => onOpenApp("about-vceezy") },
    { separator: true },
    { label: "Discord", href: "https://discord.gg/mTTGvTYKaQ" },
    { label: "X / Twitter", href: "https://x.com/VceezyNFT" },
  ];

  const goItems = [
    { label: "Spotlight Search", shortcut: "⌘K", action: () => { if (onOpenSpotlight) onOpenSpotlight(); } },
    { separator: true },
    { label: "Change Wallpaper", action: () => { if (onChangeWallpaper) onChangeWallpaper(); } },
  ];

  return (
    <motion.div
      className="fixed top-0 left-0 right-0 z-[9998] flex items-center justify-between h-[40px] px-4 border-b border-black/[0.06]"
      style={{
        background: "rgba(255,255,255,0.8)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
      }}
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      {/* Left: Logo + menus */}
      <div className="flex items-center gap-0.5">
        {/* VCEEZY logo */}
        <div className="px-2.5">
          <VceezyLogo className="text-text-primary h-4 w-auto" />
        </div>

        <MenuDropdown
          label="File"
          items={fileItems}
          isOpen={openMenu === "file"}
          onToggle={() => toggleMenu("file")}
          onClose={closeMenu}
        />
        <MenuDropdown
          label="Edit"
          items={editItems}
          isOpen={openMenu === "edit"}
          onToggle={() => toggleMenu("edit")}
          onClose={closeMenu}
        />
        <MenuDropdown
          label="View"
          items={viewItems}
          isOpen={openMenu === "view"}
          onToggle={() => toggleMenu("view")}
          onClose={closeMenu}
        />
        <MenuDropdown
          label="Help"
          items={helpItems}
          isOpen={openMenu === "help"}
          onToggle={() => toggleMenu("help")}
          onClose={closeMenu}
        />
        <MenuDropdown
          label="Go"
          items={goItems}
          isOpen={openMenu === "go"}
          onToggle={() => toggleMenu("go")}
          onClose={closeMenu}
        />
      </div>

      {/* Right: System tray */}
      <div className="flex items-center gap-3">
        <Clock />

        {/* Spotlight search icon */}
        <button
          onClick={() => { if (onOpenSpotlight) onOpenSpotlight(); }}
          className="p-1 rounded transition-colors hover:bg-black/[0.04]"
          aria-label="Spotlight search"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-[--color-text-secondary]">
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <line x1="9.5" y1="9.5" x2="13" y2="13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </button>

        {/* Wallpaper settings icon */}
        <button
          onClick={() => { if (onChangeWallpaper) onChangeWallpaper(); }}
          className="p-1 rounded transition-colors hover:bg-black/[0.04]"
          aria-label="Change wallpaper"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-[--color-text-secondary]">
            <rect x="1" y="1" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <circle cx="5" cy="5" r="1.5" stroke="currentColor" strokeWidth="1" fill="none" />
            <path d="M1 10l3-3 2 2 3-4 4 5H1z" fill="currentColor" opacity="0.3" />
          </svg>
        </button>

        {/* Notification bell */}
        <button
          onClick={() => setNotifOpen((v) => !v)}
          className={`relative p-1 rounded transition-colors ${
            notifOpen ? "bg-black/[0.08]" : "hover:bg-black/[0.04]"
          }`}
          aria-label="Notification center"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-[--color-text-secondary]">
            <path
              d="M7 1a4 4 0 014 4v3l1 1.5H2L3 8V5a4 4 0 014-4z"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M5.5 11.5a1.5 1.5 0 003 0"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
          {/* Unread badge */}
          <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-[#0066FF] border border-white" />
        </button>
        <ThemeToggle />
        <ConnectButton />
      </div>

      <NotificationCenter isOpen={notifOpen} onClose={() => setNotifOpen(false)} />
    </motion.div>
  );
}
