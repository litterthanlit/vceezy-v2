"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

interface MerchCardProps {
  name: string;
  price: string;
  sizes: string[] | null;
  available: boolean;
}

export default function MerchCard({ name, price, sizes, available }: MerchCardProps) {
  const [selectedSize, setSelectedSize] = useState<string | null>(
    sizes ? sizes[0] : null
  );
  const [notified, setNotified] = useState(false);

  const handleNotify = () => {
    setNotified(true);
    setTimeout(() => setNotified(false), 2000);
  };

  return (
    <div className="border border-border border-t-accent/30 p-5">
      {/* Product image placeholder */}
      <div className="aspect-square bg-surface border border-border flex items-center justify-center mb-4">
        <span className="font-mono text-xs text-text-muted uppercase tracking-[2px] text-center px-4">
          {name}
        </span>
      </div>

      {/* Product name */}
      <h3 className="font-mono text-sm text-accent uppercase tracking-[2px] mb-1">
        {name}
      </h3>

      {/* Price */}
      <p className="font-mono text-sm text-text-secondary mb-4">{price}</p>

      {/* Size selector */}
      {sizes && (
        <div className="flex gap-2 mb-4">
          {sizes.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setSelectedSize(size)}
              className={cn(
                "font-mono text-xs px-2.5 py-1 border cursor-pointer transition-colors",
                selectedSize === size
                  ? "border-accent text-accent"
                  : "border-border text-text-muted hover:border-accent/50 hover:text-text-secondary"
              )}
            >
              {size}
            </button>
          ))}
        </div>
      )}

      {/* Action button */}
      {available ? (
        <button
          type="button"
          onClick={handleNotify}
          disabled={notified}
          className="w-full font-mono text-sm py-2 border border-accent/40 text-accent hover:border-accent transition-colors cursor-pointer"
        >
          {notified ? "> notification registered." : "NOTIFY ME"}
        </button>
      ) : (
        <div className="w-full font-mono text-sm py-2 border border-border text-text-muted text-center">
          COMING SOON
        </div>
      )}
    </div>
  );
}
