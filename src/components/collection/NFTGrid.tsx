"use client";

import { useState, useMemo } from "react";
import NFTCard from "@/components/collection/NFTCard";
import type { CollectionNFT } from "@/lib/types";

type SortOption = "serial-asc" | "serial-desc" | "name-asc";
const PAGE_SIZE = 50;

interface NFTGridProps {
  nfts: CollectionNFT[];
  ownedSerials?: Set<number>;
}

export default function NFTGrid({ nfts, ownedSerials }: NFTGridProps) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("serial-asc");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    let result = nfts;

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (n) =>
          n.name.toLowerCase().includes(q) ||
          n.attributes.some((a) => a.value.toLowerCase().includes(q)),
      );
    }

    if (sort === "serial-asc") {
      result = [...result].sort((a, b) => a.serialNumber - b.serialNumber);
    } else if (sort === "serial-desc") {
      result = [...result].sort((a, b) => b.serialNumber - a.serialNumber);
    } else if (sort === "name-asc") {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [nfts, search, sort]);

  // Reset pagination when filters change
  const displayed = filtered.slice(0, visibleCount);

  return (
    <div>
      {/* Search + Sort bar */}
      <div className="flex gap-2 mb-6 flex-wrap items-center">
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          placeholder="Search by name or trait…"
          className="bg-surface dark:bg-bg border border-black/[0.08] dark:border-border text-text-secondary text-xs dark:text-[10px] px-3 py-1.5 rounded-full dark:rounded-none font-body flex-1 min-w-[180px] placeholder:text-text-muted focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
        />

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          className="bg-surface dark:bg-bg border border-black/[0.08] dark:border-border text-text-muted text-xs dark:text-[9px] px-3 py-1.5 rounded-full dark:rounded-none font-body ml-auto cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
        >
          <option value="serial-asc">Serial: Low → High</option>
          <option value="serial-desc">Serial: High → Low</option>
          <option value="name-asc">Name: A–Z</option>
        </select>
      </div>

      <p className="text-text-muted text-[9px] uppercase tracking-[2px] mb-4">
        {filtered.length} of {nfts.length} NFTs
      </p>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {displayed.map((nft) => (
          <NFTCard
            key={nft.serialNumber}
            nft={nft}
            isOwned={ownedSerials?.has(nft.serialNumber)}
          />
        ))}
      </div>

      {visibleCount < filtered.length && (
        <button
          onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
          className="mt-8 mx-auto block text-xs dark:text-[9px] uppercase tracking-[2px] text-text-muted hover:text-text-secondary border border-border px-5 py-2 rounded-full dark:rounded-none transition-colors cursor-pointer"
        >
          Show more ({filtered.length - visibleCount} remaining)
        </button>
      )}

      {filtered.length === 0 && (
        <p className="text-text-muted text-sm dark:text-[10px] font-body mt-8">
          No NFTs match your search.
        </p>
      )}
    </div>
  );
}
