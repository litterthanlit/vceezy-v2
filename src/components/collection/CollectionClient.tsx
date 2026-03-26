"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import NFTGrid from "@/components/collection/NFTGrid";
import NFTCard from "@/components/collection/NFTCard";
import { useWallet } from "@/hooks/useWallet";
import { useOwnedNFTs, useOwnedV1NFTs } from "@/hooks/useNFTs";
import { COLLECTION } from "@/data/collection";

export default function CollectionClient() {
  const { isConnected } = useWallet();
  const { nfts: ownedV2Nfts, isLoading: v2Loading } = useOwnedNFTs();
  const { nfts: ownedV1Nfts, isLoading: v1Loading } = useOwnedV1NFTs();

  const isLoading = v1Loading || v2Loading;

  // Match V2 owned serials against the full collection for proper images
  const ownedV2Serials = useMemo(
    () => new Set(ownedV2Nfts.map((n) => n.serialNumber)),
    [ownedV2Nfts]
  );

  const ownedV2FromCollection = useMemo(
    () => COLLECTION.filter((nft) => ownedV2Serials.has(nft.serialNumber)),
    [ownedV2Serials]
  );

  const fadeUp = {
    initial: { opacity: 0, y: 20, filter: "blur(4px)" },
    whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
    viewport: { once: true, margin: "-80px" },
    transition: { type: "spring" as const, stiffness: 100, damping: 30 },
  };

  const totalOwned = ownedV1Nfts.length + ownedV2FromCollection.length;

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
          ) : totalOwned === 0 ? (
            <p className="text-text-muted text-sm dark:text-[10px] tracking-normal dark:tracking-[2px] dark:uppercase">
              No VCEEZYs found in this wallet
            </p>
          ) : (
            <>
              {/* V1 owned */}
              {ownedV1Nfts.length > 0 && (
                <div className="mb-8">
                  <p className="text-text-muted text-xs uppercase tracking-widest mb-4">
                    V1 Collection — {ownedV1Nfts.length} owned
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {ownedV1Nfts.map((nft) => (
                      <NFTCard key={`v1-${nft.serialNumber}`} nft={nft} isOwned />
                    ))}
                  </div>
                </div>
              )}

              {/* V2 owned */}
              {ownedV2FromCollection.length > 0 && (
                <div>
                  <p className="text-text-muted text-xs uppercase tracking-widest mb-4">
                    V2 Collection — {ownedV2FromCollection.length} owned
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {ownedV2FromCollection.map((nft) => (
                      <NFTCard key={`v2-${nft.serialNumber}`} nft={nft} isOwned />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="mt-8 h-px bg-border" />
        </motion.section>
      )}

      {/* Page heading */}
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
        ownedSerials={isConnected ? ownedV2Serials : undefined}
      />
    </>
  );
}
