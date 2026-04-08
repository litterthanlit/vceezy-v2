"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import VceezyLogo from "@/components/layout/VceezyLogo";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import ConnectButton from "@/components/wallet/ConnectButton";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { useColorScheme } from "@/hooks/useColorScheme";

const NAV_LINKS = [
  { label: "Lost Tapes", darkLabel: "LOST_TAPES", href: "/lost-tapes" },
  { label: "Player", darkLabel: "PLAYER", href: "/player" },
  { label: "Collection", darkLabel: "COLLECTION", href: "/collection" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { scheme } = useColorScheme();
  const isDark = scheme === "dark";
  const isHome = pathname === "/";

  // On homepage in light mode, force dark styling (dark video wallpaper)
  const forceDark = isHome && !isDark;
  const visualDark = isDark || forceDark;

  // Navbar visibility:
  // - Homepage: always visible
  // - Other pages: show on scroll up, hide on scroll down
  const [navVisible, setNavVisible] = useState(true);
  const lastY = useRef(0);

  useEffect(() => {
    lastY.current = window.scrollY;

    if (isHome) {
      setNavVisible(true);
      return;
    }

    const onScroll = () => {
      const y = window.scrollY;

      if (Math.abs(y - lastY.current) > 5) {
        setNavVisible(y < lastY.current || y < 10);
        lastY.current = y;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, [isHome]);

  return (
    <motion.nav
      initial={{ y: "-100%", opacity: 0 }}
      animate={{
        y: navVisible ? "0%" : "-100%",
        opacity: navVisible ? 1 : 0,
      }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className={cn(
        "fixed top-0 left-0 right-0 z-[9999]",
        "pt-[env(safe-area-inset-top)]",
        visualDark
          ? "bg-[#0c0c0f]/85 backdrop-blur-xl border-b border-white/10"
          : "bg-bg/85 backdrop-blur-xl shadow-[0_1px_0_rgba(0,0,0,0.04)] border-b border-transparent"
      )}
      style={{ pointerEvents: navVisible ? "auto" : "none" }}
    >
      <div className={cn("flex items-center justify-between px-5 sm:px-8 max-w-7xl mx-auto", visualDark ? "h-14" : "h-16")}>
        {/* Brand */}
        <Link href="/" className="flex items-center group">
          {visualDark ? (
            <img
              src="/images/vceezy-nav-logo-og.svg"
              alt="VCEEZY"
              className="h-5 w-auto"
            />
          ) : (
            <VceezyLogo className="text-text-primary" />
          )}
        </Link>

        {/* Right side — nav links + connect button pushed right */}
        <div className={cn("flex items-center", visualDark ? "gap-6" : "gap-8")}>
          {/* Nav links — desktop */}
          <div className={cn("hidden md:flex items-center", visualDark ? "gap-6" : "gap-7")}>
            {NAV_LINKS.map(({ label, darkLabel, href }) => {
              const isActive = href.startsWith("/#") ? pathname === "/" : pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "relative transition-colors duration-150",
                    "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                    visualDark
                      ? cn(
                          "text-sm uppercase tracking-[2px]",
                          isActive
                            ? "text-white/70 font-normal"
                            : "text-white/40 hover:text-white/70 font-normal"
                        )
                      : cn(
                          "text-[13px] tracking-normal",
                          isActive
                            ? "text-text-primary font-medium"
                            : "text-text-muted hover:text-text-primary font-normal"
                        ),
                    !darkLabel && visualDark && "hidden"
                  )}
                >
                  {visualDark ? (darkLabel ?? label) : label}
                </Link>
              );
            })}
          </div>

          {/* Theme toggle — hidden on homepage (dock has portal switch) */}
          {!isHome && <ThemeToggle />}

          <ConnectButton />

          {/* Hamburger */}
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className={cn(
              "md:hidden p-2.5 rounded-lg",
              "transition-colors duration-150",
              "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
              visualDark
                ? "text-white/50 hover:text-white/80 hover:bg-transparent"
                : "text-text-secondary hover:text-text-primary hover:bg-accent-soft"
            )}
          >
            {visualDark ? (
              <span className="text-base leading-none">☰</span>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden="true"
              >
                {menuOpen ? (
                  <path
                    d="M4 4l10 10M14 4L4 14"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M2 4.5h14M2 9h14M2 13.5h14"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div
          className={cn(
            "md:hidden flex flex-col",
            visualDark
              ? "mx-0 mb-0 rounded-none shadow-none bg-[#0c0c0f]/95 backdrop-blur-xl border-b border-white/10 px-4 py-3 gap-4"
              : "mx-3 mb-3 rounded-[--radius-panel] shadow-[--shadow-dropdown] bg-surface border border-border px-4 py-3 gap-1"
          )}
        >
          {NAV_LINKS.map(({ label, darkLabel, href }) => {
            const isActive = href.startsWith("/#") ? pathname === "/" : pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  "transition-colors duration-150",
                  "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
                  visualDark
                    ? cn(
                        "px-0 py-0 rounded-none text-sm uppercase tracking-[2px]",
                        isActive
                          ? "bg-transparent text-white/70 font-normal"
                          : "text-white/40 hover:text-white/70 hover:bg-transparent font-normal"
                      )
                    : cn(
                        "flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm tracking-normal",
                        isActive
                          ? "bg-accent-soft text-text-primary font-medium"
                          : "text-text-secondary hover:bg-accent-soft hover:text-text-primary font-normal"
                      ),
                  !darkLabel && visualDark && "hidden"
                )}
              >
                {visualDark ? (darkLabel ?? label) : label}
              </Link>
            );
          })}
        </div>
      )}
    </motion.nav>
  );
}
