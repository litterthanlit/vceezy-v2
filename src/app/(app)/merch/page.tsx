"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import MerchCard from "@/components/merch/MerchCard";

const MERCH_ITEMS = [
  { name: "VCEEZY TEE", price: "$45", sizes: ["S", "M", "L", "XL"], available: true },
  { name: "VCEEZY HOODIE", price: "$85", sizes: ["S", "M", "L", "XL"], available: true },
  { name: "VERCURY POSTER", price: "$25", sizes: null, available: true },
  { name: "LOST TAPES VINYL", price: "$35", sizes: null, available: false },
  { name: "VCEEZY CAP", price: "$30", sizes: ["ONE SIZE"], available: true },
  { name: "FREQUENCY STICKER PACK", price: "$12", sizes: null, available: true },
];

export default function MerchPage() {
  const [hasAccess, setHasAccess] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [granted, setGranted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem("vceezy-merch-access") === "true") {
      setHasAccess(true);
    } else {
      inputRef.current?.focus();
    }
  }, []);

  const handleSubmit = () => {
    if (password === "unemployment") {
      setError(false);
      setGranted(true);
      sessionStorage.setItem("vceezy-merch-access", "true");
      setTimeout(() => setHasAccess(true), 800);
    } else {
      setError(true);
      setPassword("");
    }
  };

  // Access gate
  if (!hasAccess) {
    return (
      <div className="min-h-dvh flex flex-col justify-center max-w-3xl mx-auto px-6 sm:px-8">
        <div className="font-mono text-sm space-y-2">
          <div className="text-text-muted">&gt; MERCH STORE // RESTRICTED ACCESS</div>
          <div className="text-text-muted">&gt; Enter access code:</div>
          {!granted && (
            <div className="flex items-center gap-2">
              <span className="text-accent">&gt;</span>
              <input
                ref={inputRef}
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                className="bg-transparent text-accent outline-none font-mono text-sm caret-accent flex-1"
                style={{ WebkitTextSecurity: "disc" } as React.CSSProperties}
                autoComplete="off"
                aria-label="Access code"
              />
            </div>
          )}
          {error && (
            <div className="text-error">&gt; access denied. invalid credentials.</div>
          )}
          {granted && (
            <div className="text-accent">&gt; Access granted. Loading merch store...</div>
          )}
          <div className="pt-4">
            <Link href="/" className="font-mono text-sm text-text-muted hover:text-accent transition-colors">
              ← back to vercury
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Merch store
  return (
    <div className="min-h-dvh pt-28 pb-16 px-6 sm:px-8 max-w-3xl mx-auto">
      <Link href="/" className="font-mono text-sm text-text-muted hover:text-accent transition-colors mb-8 inline-block">
        ← back to vercury
      </Link>

      <h1 className="font-display text-[clamp(16px,4vw,28px)] text-accent tracking-[6px] mb-2">
        VCEEZY MERCH
      </h1>
      <p className="font-mono text-sm text-text-muted tracking-[2px] uppercase mb-10">
        // restricted access
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {MERCH_ITEMS.map((item) => (
          <MerchCard
            key={item.name}
            name={item.name}
            price={item.price}
            sizes={item.sizes}
            available={item.available}
          />
        ))}
      </div>
    </div>
  );
}
