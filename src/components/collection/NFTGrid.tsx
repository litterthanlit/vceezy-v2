"use client";

import { useState, useMemo } from "react";
import NFTCard from "@/components/collection/NFTCard";
import { cn } from "@/lib/cn";
import type { MusicNFT } from "@/lib/types";

type RarityFilter = "ALL" | "COMMON" | "RARE" | "LEGENDARY" | "COSMIC";
type SortOption = "price-asc" | "price-desc" | "name-asc";

const RARITY_OPTIONS: RarityFilter[] = ["ALL", "COMMON", "RARE", "LEGENDARY", "COSMIC"];

interface NFTGridProps {
  nfts: MusicNFT[];
}

export default function NFTGrid({ nfts }: NFTGridProps) {
  const [filter, setFilter] = useState<RarityFilter>("ALL");
  const [sort, setSort] = useState<SortOption>("price-asc");

  const filtered = useMemo(() => {
    let result = filter === "ALL"
      ? nfts
      : nfts.filter((n) => n.nft.rarity.toUpperCase() === filter);

    if (sort === "price-asc") {
      result = [...result].sort((a, b) => a.nft.price - b.nft.price);
    } else if (sort === "price-desc") {
      result = [...result].sort((a, b) => b.nft.price - a.nft.price);
    } else if (sort === "name-asc") {
      result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    }

    return result;
  }, [nfts, filter, sort]);

  return (
    <div>
      {/* Filter + Sort bar */}
      <div className="flex gap-2 mb-6 flex-wrap items-center">
        {RARITY_OPTIONS.map((option) => (
          <button
            key={option}
            onClick={() => setFilter(option)}
            aria-pressed={filter === option}
            className={cn(
              "text-xs dark:text-[9px] uppercase tracking-[1px] px-3 dark:px-2.5 py-1.5 dark:py-1 rounded-full font-body transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
              filter === option
                ? "bg-accent text-white dark:bg-transparent dark:border dark:border-accent/30 dark:text-accent"
                : "bg-transparent border border-black/[0.08] dark:bg-transparent dark:border dark:border-border text-text-muted hover:text-text-secondary"
            )}
          >
            {option}
          </button>
        ))}

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          className="bg-surface dark:bg-bg border border-black/[0.08] dark:border-border text-text-muted text-xs dark:text-[9px] px-3 py-1.5 rounded-full font-body ml-auto cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
        >
          <option value="price-asc">Price: Low</option>
          <option value="price-desc">Price: High</option>
          <option value="name-asc">Name: A-Z</option>
        </select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.map((nft) => (
          <NFTCard key={nft.id} nft={nft} />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-text-muted text-sm dark:text-[10px] font-body mt-8">No NFTs found for this filter.</p>
      )}
    </div>
  );
}
