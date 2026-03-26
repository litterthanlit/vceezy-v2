"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import NFTGrid from "@/components/collection/NFTGrid";
import NFTCard from "@/components/collection/NFTCard";
import { useWallet } from "@/hooks/useWallet";
import { useOwnedNFTs } from "@/hooks/useNFTs";
import { COLLECTION } from "@/data/collection";

export default function CollectionClient() {
  const { isConnected } = useWallet();
  const { nfts: ownedNfts, isLoading } = useOwnedNFTs();

  // Match owned serials against the full collection to get proper images/metadata
  const ownedSerials = useMemo(
    () => new Set(ownedNfts.map((n) => n.serialNumber)),
    [ownedNfts]
  );

  const ownedFromCollection = useMemo(
    () => COLLECTION.filter((nft) => ownedSerials.has(nft.serialNumber)),
    [ownedSerials]
  );

  const fadeUp = {
    initial: { opacity: 0, y: 20, filter: "blur(4px)" },
    whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
    viewport: { once: true, margin: "-80px" },
    transition: { type: "spring" as const, stiffness: 100, damping: 30 },
  };

  return (
    <>
      {/* Owned NFTs section — only when wallet connected */}
      {isConnected && (
        <motion.section {...fadeUp} className="mb-12">
          <h2 className="font-heading text-2xl sm:text-3xl font-medium dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[4px] mb-2">
            <span className="dark:hidden">Your VCEEZYs</span>
            <span className="hidden dark:inline">YOUR_VCEEZY</span>
          </h2>

          {isLoading ? (
            <p className="text-text-muted text-sm dark:text-[10px] tracking-normal dark:tracking-[2px] dark:uppercase">
              Loading your collection...
            </p>
          ) : ownedFromCollection.length === 0 ? (
            <p className="text-text-muted text-sm dark:text-[10px] tracking-normal dark:tracking-[2px] dark:uppercase">
              No VCEEZYs found in this wallet
            </p>
          ) : (
            <>
              <p className="text-text-muted text-sm dark:text-[10px] tracking-normal dark:tracking-[2px] dark:uppercase mb-6">
                {ownedFromCollection.length} VCEEZY{ownedFromCollection.length !== 1 ? "s" : ""} in
                your wallet
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {ownedFromCollection.map((nft) => (
                  <NFTCard key={nft.serialNumber} nft={nft} isOwned />
                ))}
              </div>
            </>
          )}

          <div className="mt-8 h-px bg-border" />
        </motion.section>
      )}

      {/* Page heading — "Collection" when disconnected, "Full Collection" when connected */}
      <h1 className="font-heading text-3xl sm:text-4xl font-medium dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[4px] mb-2">
        {isConnected ? (
          <>
            <span className="dark:hidden">Full Collection</span>
            <span className="hidden dark:inline">FULL_ARCHIVE</span>
          </>
        ) : (
          <>
            <span className="dark:hidden">Collection</span>
            <span className="hidden dark:inline">ARCHIVE</span>
          </>
        )}
      </h1>
      <p className="text-text-muted text-sm dark:text-[10px] tracking-normal dark:tracking-[2px] dark:uppercase mb-8">
        500 uniquely designed 3D NFTs — Music + Fashion + Survival on Hedera
      </p>
      <NFTGrid
        nfts={COLLECTION}
        ownedSerials={isConnected ? ownedSerials : undefined}
      />
    </>
  );
}
