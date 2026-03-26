"use client";

import { useEffect, useRef, useState } from "react";
import { useWallet } from "@/hooks/useWallet";
import { cn } from "@/lib/cn";

interface ConnectButtonProps {
  className?: string;
}

function truncateAccountId(id: string): string {
  if (id.length <= 12) return id;
  return `${id.slice(0, 7)}...${id.slice(-3)}`;
}

export default function ConnectButton({ className }: ConnectButtonProps) {
  const { isConnected, isConnecting, accountId, balance, network, connect, disconnect } =
    useWallet();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropdownOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDropdownOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  // Light: text-sm, rounded, comfortable padding
  // Dark: tiny monospace, square, tight
  const baseButtonClass =
    "text-sm dark:text-[9px] px-4 py-2 dark:px-3 dark:py-1.5 tracking-normal dark:uppercase dark:tracking-[2px] rounded-full dark:rounded-none font-body transition-all duration-150 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2" +
    " hover:scale-[1.02] active:scale-[0.97] dark:hover:scale-100 dark:active:scale-100";

  if (isConnecting) {
    return (
      <button
        disabled
        className={cn(
          baseButtonClass,
          // Light: filled with muted accent-soft
          "bg-accent-soft text-text-muted",
          // Dark: terminal border
          "dark:bg-transparent dark:border dark:border-border",
          "opacity-70",
          className
        )}
      >
        <span className="dark:hidden">Connecting...</span>
        <span className="hidden dark:inline">
          connecting<span className="blink">_</span>
        </span>
      </button>
    );
  }

  if (isConnected && accountId) {
    return (
      <div ref={containerRef} className="relative">
        <button
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-label={`Wallet: ${accountId}. Click to open wallet menu`}
          aria-expanded={dropdownOpen}
          className={cn(
            baseButtonClass,
            // Light: subtle filled chip
            "bg-accent-soft text-text-secondary hover:bg-border font-medium",
            // Dark: terminal bracketed
            "dark:bg-transparent dark:border dark:border-accent/30 dark:text-accent/60 dark:hover:border-accent/50 dark:hover:text-accent/80 dark:font-normal",
            className
          )}
        >
          <span className="dark:hidden">{truncateAccountId(accountId)}</span>
          <span className="hidden dark:inline">[ {truncateAccountId(accountId)} ]</span>
        </button>

        {dropdownOpen && (
          <div
            className={cn(
              "absolute right-0 top-full mt-2 dark:mt-1 z-50",
              "rounded-[--radius-panel] dark:rounded-none",
              "shadow-[--shadow-dropdown] dark:shadow-none",
              "bg-surface dark:bg-bg",
              "border border-border",
              "p-4 dark:p-3",
              "min-w-[240px] dark:min-w-[200px]"
            )}
          >
            {/* Account ID + copy */}
            <div className="flex items-center justify-between mb-3 dark:mb-2">
              <span className="text-xs dark:text-[10px] text-text-secondary font-body font-normal dark:font-normal">
                {accountId}
              </span>
              <button
                onClick={() => void navigator.clipboard.writeText(accountId)}
                aria-label="Copy account ID"
                className={cn(
                  "ml-3 text-xs dark:text-[9px] font-body cursor-pointer",
                  "px-2 py-0.5 rounded-md dark:rounded-none dark:px-0 dark:py-0",
                  "bg-accent-soft hover:bg-border dark:bg-transparent",
                  "text-text-secondary hover:text-text-primary dark:text-text-muted dark:hover:text-text-secondary",
                  "transition-colors duration-100",
                  "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
                )}
              >
                <span className="dark:hidden">Copy</span>
                <span className="hidden dark:inline">[copy]</span>
              </button>
            </div>

            {/* Balance */}
            <div className="text-text-primary dark:text-accent font-medium dark:font-normal text-sm dark:text-[10px] font-body mb-1">
              ℏ {balance?.toLocaleString() || "0"}
            </div>

            {/* Network */}
            <div className="text-text-muted text-xs dark:text-[9px] font-body mb-4 dark:mb-3">
              {network}
            </div>

            {/* Divider — light only */}
            <div className="border-t border-border dark:hidden mb-3" />

            {/* Disconnect */}
            <button
              onClick={() => {
                void disconnect();
                setDropdownOpen(false);
              }}
              className={cn(
                "font-body cursor-pointer transition-colors duration-100",
                "text-xs dark:text-[9px]",
                // Light: subtle error text, underline on hover
                "text-error hover:text-error/80 hover:underline",
                // Dark: same
                "dark:text-error dark:hover:underline",
                "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
              )}
            >
              <span className="dark:hidden">Disconnect wallet</span>
              <span className="hidden dark:inline">disconnect</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // Disconnected
  return (
    <button
      onClick={() => void connect()}
      className={cn(
        baseButtonClass,
        // Light: filled solid — accent bg, white text, slight shadow on hover
        "bg-accent text-white font-medium hover:bg-accent/85 hover:shadow-[0_2px_8px_rgba(0,0,0,0.12)]",
        // Dark: terminal hollow
        "dark:bg-transparent dark:text-text-muted dark:border dark:border-border dark:hover:border-border-active dark:hover:text-text-secondary dark:font-normal dark:shadow-none",
        className
      )}
    >
      <span className="dark:hidden">Connect</span>
      <span className="hidden dark:inline">[ connect ]</span>
    </button>
  );
}
