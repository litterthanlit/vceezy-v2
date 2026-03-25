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
    "text-[9px] border px-3 py-1.5 uppercase tracking-[2px] font-body transition-colors cursor-pointer";

  if (isConnecting) {
    return (
      <button
        disabled
        className={cn(
          baseButtonClass,
          "border-border text-text-muted opacity-70",
          className
        )}
      >
        connecting<span className="blink">_</span>
      </button>
    );
  }

  if (isConnected && accountId) {
    return (
      <div ref={containerRef} className="relative">
        <button
          onClick={() => setDropdownOpen((prev) => !prev)}
          className={cn(
            baseButtonClass,
            "border-accent/30 text-accent/60 hover:border-accent/50 hover:text-accent/80",
            className
          )}
        >
          [ {truncateAccountId(accountId)} ]
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 top-full mt-1 bg-bg border border-border p-3 min-w-[200px] z-50">
            {/* Account ID + copy */}
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-text-secondary font-body">{accountId}</span>
              <button
                onClick={() => void navigator.clipboard.writeText(accountId)}
                className="text-[9px] text-text-muted hover:text-text-secondary ml-2 font-body cursor-pointer"
              >
                [copy]
              </button>
            </div>

            {/* Balance */}
            <div className="text-accent text-[10px] font-body mb-1">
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
              className="text-error text-[9px] font-body hover:underline cursor-pointer"
            >
              disconnect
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
        "border-border text-text-muted hover:border-border-active hover:text-text-secondary",
        className
      )}
    >
      [ connect ]
    </button>
  );
}
