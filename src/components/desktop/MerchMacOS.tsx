"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/cn";

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const MERCH_ITEMS = [
  { name: "VCEEZY TEE", price: "$45", sizes: ["S", "M", "L", "XL"], available: true },
  { name: "VCEEZY HOODIE", price: "$85", sizes: ["S", "M", "L", "XL"], available: true },
  { name: "VERCURY POSTER", price: "$25", sizes: null, available: true },
  { name: "LOST TAPES VINYL", price: "$35", sizes: null, available: false },
  { name: "VCEEZY CAP", price: "$30", sizes: ["ONE SIZE"], available: true },
  { name: "FREQUENCY STICKER PACK", price: "$12", sizes: null, available: true },
];

// ---------------------------------------------------------------------------
// MerchCardMacOS
// ---------------------------------------------------------------------------

function MerchCardMacOS({
  name,
  price,
  sizes,
  available,
  index,
}: {
  name: string;
  price: string;
  sizes: string[] | null;
  available: boolean;
  index: number;
}) {
  const [selectedSize, setSelectedSize] = useState<string | null>(
    sizes ? sizes[0] : null,
  );
  const [notified, setNotified] = useState(false);

  const handleNotify = () => {
    setNotified(true);
    setTimeout(() => setNotified(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        type: "spring",
        stiffness: 100,
        damping: 30,
        delay: index * 0.08,
      }}
      whileHover={{
        y: -4,
        transition: { type: "spring", stiffness: 300, damping: 20 },
      }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: "#3A3A3A",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {/* Image placeholder */}
      <div
        className="aspect-square flex items-center justify-center"
        style={{ background: "#333" }}
      >
        <span className="text-[11px] text-white/30 uppercase tracking-[2px] text-center px-4 font-sans">
          {name}
        </span>
      </div>

      {/* Info */}
      <div className="p-3">
        {/* Name + price */}
        <h4 className="text-[13px] font-medium text-white/90 mb-0.5 font-sans">
          {name}
        </h4>
        <p className="text-[13px] text-white/50 mb-3 font-sans">{price}</p>

        {/* Size selector */}
        {sizes && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                className={cn(
                  "text-[11px] px-2.5 py-1 rounded-full border cursor-pointer transition-colors font-sans",
                  selectedSize === size
                    ? "border-white/40 text-white/90"
                    : "border-white/10 text-white/40 hover:border-white/25 hover:text-white/60",
                )}
              >
                {size}
              </button>
            ))}
          </div>
        )}

        {/* Action */}
        {available ? (
          <button
            type="button"
            onClick={handleNotify}
            disabled={notified}
            className={cn(
              "w-full text-[12px] py-2 rounded-full cursor-pointer transition-colors font-sans",
              notified
                ? "bg-green-500/20 text-green-400 border border-green-500/30"
                : "bg-white/10 text-white/70 hover:bg-white/15 border border-transparent",
            )}
          >
            {notified ? "Notification registered" : "Notify Me"}
          </button>
        ) : (
          <div className="w-full text-[12px] py-2 rounded-full bg-white/[0.04] text-white/25 text-center font-sans">
            Coming Soon
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// MerchMacOS (password gate + store)
// ---------------------------------------------------------------------------

export default function MerchMacOS() {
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

  // ---- Password gate ----
  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 text-center">
        <div className="text-4xl mb-4">🔒</div>
        <p className="text-[13px] text-white/50 mb-5 font-sans">
          Restricted area. Enter access code.
        </p>

        <AnimatePresence mode="wait">
          {!granted ? (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 100, damping: 30 }}
              className="flex items-center gap-2"
            >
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
                placeholder="Access code"
                className="px-3 py-1.5 rounded-lg text-[13px] text-white outline-none font-sans placeholder:text-white/25"
                style={{ background: "#1E1E1E" }}
                autoComplete="off"
                aria-label="Access code"
              />
              <button
                type="button"
                onClick={handleSubmit}
                className="px-4 py-1.5 rounded-lg text-[12px] text-white/80 hover:text-white cursor-pointer transition-colors font-sans"
                style={{ background: "#1E1E1E" }}
              >
                Enter
              </button>
            </motion.div>
          ) : (
            <motion.p
              key="granted"
              initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ type: "spring", stiffness: 100, damping: 30 }}
              className="text-[13px] text-green-400 font-sans"
            >
              Access granted. Loading...
            </motion.p>
          )}
        </AnimatePresence>

        {error && (
          <motion.p
            initial={{ opacity: 0, y: 4, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 100, damping: 30 }}
            className="text-[13px] text-red-400 mt-3 font-sans"
          >
            Access denied.
          </motion.p>
        )}
      </div>
    );
  }

  // ---- Merch store ----
  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(4px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 100, damping: 30 }}
      className="p-6 overflow-y-auto h-full"
    >
      {/* Header */}
      <div className="flex items-baseline justify-between mb-6">
        <h2 className="text-[15px] font-medium text-white/90 font-sans">
          VCEEZY Merch
        </h2>
        <span className="text-[11px] text-white/30 uppercase tracking-wider font-sans">
          Restricted Access
        </span>
      </div>

      {/* Product grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {MERCH_ITEMS.map((item, i) => (
          <MerchCardMacOS
            key={item.name}
            name={item.name}
            price={item.price}
            sizes={item.sizes}
            available={item.available}
            index={i}
          />
        ))}
      </div>
    </motion.div>
  );
}
