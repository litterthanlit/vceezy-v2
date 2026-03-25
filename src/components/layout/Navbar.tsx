"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import ConnectButton from "@/components/wallet/ConnectButton";

const NAV_LINKS = [
  { label: "PLAYER", href: "/player" },
  { label: "COLLECTION", href: "/collection" },
  { label: "ARCHIVE", href: "/archive" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav
      className={cn(
        "fixed top-0 left-0 right-0 z-30",
        "pt-[env(safe-area-inset-top)]",
        "bg-bg border-b border-border"
      )}
    >
      <div className="flex items-center justify-between px-4 h-12">
        {/* Left: Brand */}
        <span className="font-display text-[10px] tracking-[3px] text-accent navbar-brand">
          VCEEZY
        </span>

        {/* Center: Nav links (desktop) */}
        <div className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "text-[9px] uppercase tracking-[2px] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                pathname === href
                  ? "text-text-secondary"
                  : "text-text-muted hover:text-text-secondary"
              )}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Right: Wallet placeholder + mobile hamburger */}
        <div className="flex items-center gap-3">
          <ConnectButton />

          {/* Hamburger — mobile only */}
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden text-text-muted hover:text-text-secondary transition-colors text-base leading-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
          >
            ☰
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className="md:hidden flex flex-col border-t border-border bg-bg px-4 py-3 gap-4">
          {NAV_LINKS.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "text-[9px] uppercase tracking-[2px] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                pathname === href
                  ? "text-text-secondary"
                  : "text-text-muted hover:text-text-secondary"
              )}
            >
              {label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
