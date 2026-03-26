"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import ConnectButton from "@/components/wallet/ConnectButton";

const NAV_LINKS = [
  { label: "Player", darkLabel: "PLAYER", href: "/player" },
  { label: "Collection", darkLabel: "COLLECTION", href: "/collection" },
  { label: "Archive", darkLabel: "ARCHIVE", href: "/archive" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav
      className={cn(
        "fixed top-0 left-0 right-0 z-30",
        "pt-[env(safe-area-inset-top)]",
        "bg-bg/80 backdrop-blur-lg dark:backdrop-blur-none dark:bg-bg border-b border-border"
      )}
    >
      <div className="flex items-center justify-between px-4 sm:px-6 h-14 dark:h-12 max-w-7xl mx-auto dark:mx-0">
        {/* Brand */}
        <Link href="/" className="flex items-center">
          <span className="font-display text-lg dark:text-[10px] font-bold dark:font-normal tracking-tight dark:tracking-[3px] text-text-primary dark:text-accent">
            VCEEZY
          </span>
        </Link>

        {/* Nav links (desktop) */}
        <div className="hidden md:flex items-center gap-8 dark:gap-6">
          {NAV_LINKS.map(({ label, darkLabel, href }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "text-sm dark:text-[9px] dark:uppercase tracking-normal dark:tracking-[2px] transition-colors",
                "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                pathname === href
                  ? "text-text-primary dark:text-text-secondary font-medium dark:font-normal"
                  : "text-text-muted hover:text-text-primary dark:hover:text-text-secondary"
              )}
            >
              <span className="dark:hidden">{label}</span>
              <span className="hidden dark:inline">{darkLabel}</span>
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <ConnectButton />

          {/* Hamburger */}
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden text-text-muted hover:text-text-primary dark:hover:text-text-secondary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="dark:hidden">
              <path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <span className="hidden dark:inline text-base leading-none">☰</span>
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className="md:hidden flex flex-col border-t border-border bg-bg px-4 sm:px-6 py-3 gap-4">
          {NAV_LINKS.map(({ label, darkLabel, href }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "text-sm dark:text-[9px] dark:uppercase tracking-normal dark:tracking-[2px] transition-colors",
                "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                pathname === href
                  ? "text-text-primary dark:text-text-secondary"
                  : "text-text-muted hover:text-text-primary dark:hover:text-text-secondary"
              )}
            >
              <span className="dark:hidden">{label}</span>
              <span className="hidden dark:inline">{darkLabel}</span>
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
