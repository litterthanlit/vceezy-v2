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

  const baseButtonClass =
    "text-[13px] dark:text-[9px] px-3 py-1.5 uppercase tracking-[1px] dark:tracking-[2px] rounded-[--radius-button] font-body transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2";

  if (isConnecting) {
    return (
      <button
        disabled
        className={cn(
          baseButtonClass,
          "bg-accent-soft text-text-muted",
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
            "bg-accent-soft text-text-secondary hover:bg-border",
            "dark:bg-transparent dark:border dark:border-accent/30 dark:text-accent/60 dark:hover:border-accent/50 dark:hover:text-accent/80",
            className
          )}
        >
          <span className="dark:hidden">{truncateAccountId(accountId)}</span>
          <span className="hidden dark:inline">[ {truncateAccountId(accountId)} ]</span>
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 top-full mt-2 dark:mt-1 rounded-[--radius-panel] shadow-[--shadow-dropdown] bg-surface dark:bg-bg border border-border p-4 dark:p-3 min-w-[220px] dark:min-w-[200px] z-50">
            {/* Account ID + copy */}
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-text-secondary font-body">{accountId}</span>
              <button
                onClick={() => void navigator.clipboard.writeText(accountId)}
                aria-label="Copy account ID"
                className="text-[9px] text-text-muted hover:text-text-secondary ml-2 font-body cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
              >
                <span className="dark:hidden">Copy</span>
                <span className="hidden dark:inline">[copy]</span>
              </button>
            </div>

            {/* Balance */}
            <div className="text-success dark:text-accent font-medium dark:font-normal text-[10px] font-body mb-1">
              ℏ {balance?.toLocaleString() || "0"}
            </div>

            {/* Network */}
            <div className="text-text-muted text-[9px] font-body mb-3">{network}</div>

            {/* Disconnect */}
            <button
              onClick={() => {
                void disconnect();
                setDropdownOpen(false);
              }}
              className="text-error text-[9px] font-body hover:underline cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
            >
              <span className="dark:hidden">Disconnect</span>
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
        "bg-accent text-white hover:bg-accent/90",
        "dark:bg-transparent dark:text-text-muted dark:border dark:border-border dark:hover:border-border-active dark:hover:text-text-secondary",
        className
      )}
    >
      <span className="dark:hidden">Connect</span>
      <span className="hidden dark:inline">[ connect ]</span>
    </button>
  );
}
