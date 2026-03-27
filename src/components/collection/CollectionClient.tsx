"use client";

import { useMemo, useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import NFTGrid from "@/components/collection/NFTGrid";
import NFTGridSkeleton from "@/components/collection/NFTGridSkeleton";
import NFTCard from "@/components/collection/NFTCard";
import { useWallet } from "@/hooks/useWallet";
import { useOwnedNFTs, useOwnedV1NFTs } from "@/hooks/useNFTs";
import { COLLECTION } from "@/data/collection";
import {
  queryNFTsForAccount,
  VCEEZY_V2_TOKEN_ID,
  VCEEZY_V1_CLASSIC_TOKENS,
  VCEEZY_V1_ULTRA_RARE_TOKENS,
  VCEEZY_V1_SPECIAL_TOKENS,
  VCEEZY_VIP_GREEN_TOKENS,
  VCEEZY_VIP_SILVER_TOKENS,
  VCEEZY_COLLAB_TOKENS,
  VCEEZY_V1_TOKEN_ID,
  getV1SerialInfo,
} from "@/lib/hedera";
import type { CollectionNFT } from "@/lib/types";

function fetchWithTimeout(url: string, ms = 8000): Promise<Response> {
  return Promise.race([
    fetch(url),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("IPFS timeout")), ms)
    ),
  ]);
}

// All browsable collections
const COLLECTIONS = [
  { key: "v2", label: "V2 Collection", tokenId: VCEEZY_V2_TOKEN_ID, count: 500 },
  { key: "v1", label: "V1 Collection", tokenId: VCEEZY_V1_TOKEN_ID, count: 111 },
  // VCEEZY Special
  { key: "vip-green", label: "VIP Membership Green", tokenId: VCEEZY_VIP_GREEN_TOKENS[0], count: 10 },
  { key: "vip-silver", label: "VIP Membership Silver", tokenId: VCEEZY_VIP_SILVER_TOKENS[0], count: 15 },
  ...VCEEZY_V1_SPECIAL_TOKENS.filter((t) => t.title !== "The One").map((t) => ({
    key: `special-${t.id}`, label: t.title, tokenId: t.id, count: t.mint,
  })),
  ...VCEEZY_COLLAB_TOKENS.map((t) => ({
    key: `collab-${t.id}`, label: t.title, tokenId: t.id, count: null as number | null,
  })),
];

// Simplified filter tabs
const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "v2", label: "V2" },
  { key: "v1", label: "V1" },
  { key: "special", label: "Special" },
];

export default function CollectionClient() {
  const { isConnected } = useWallet();
  const { nfts: ownedV2Nfts, isLoading: v2Loading } = useOwnedNFTs();
  const { nfts: ownedV1Nfts, isLoading: v1Loading } = useOwnedV1NFTs();
  const [activeFilter, setActiveFilter] = useState("all");
  const [mirrorNfts, setMirrorNfts] = useState<CollectionNFT[]>([]);
  const [mirrorLoading, setMirrorLoading] = useState(false);

  const isLoading = v1Loading || v2Loading;

  const ownedV2Serials = useMemo(
    () => new Set(ownedV2Nfts.map((n) => n.serialNumber)),
    [ownedV2Nfts]
  );

  const ownedV2FromCollection = useMemo(
    () => COLLECTION.filter((nft) => ownedV2Serials.has(nft.serialNumber)),
    [ownedV2Serials]
  );

  // Build a map of tokenId -> local image from our token definitions
  const localImageMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of VCEEZY_V1_CLASSIC_TOKENS) map.set(t.id, t.image);
    for (const t of VCEEZY_V1_ULTRA_RARE_TOKENS) map.set(t.id, t.image);
    for (const t of VCEEZY_V1_SPECIAL_TOKENS) if (t.image) map.set(t.id, t.image);
    for (const id of VCEEZY_VIP_GREEN_TOKENS) map.set(id, "/images/v1/special/vip-green.png");
    for (const id of VCEEZY_VIP_SILVER_TOKENS) map.set(id, "/images/v1/special/vip-silver.png");
    return map;
  }, []);

  // Patch owned V1 NFTs with local images
  const ownedV1WithImages = useMemo(
    () => ownedV1Nfts.map((nft) => {
      // Main V1 token — use serial-to-design mapping
      if (nft.tokenId === VCEEZY_V1_TOKEN_ID) {
        const info = getV1SerialInfo(nft.serialNumber);
        if (info) {
          const isUR = nft.serialNumber <= 10;
          const isTheOne = nft.serialNumber === 11;
          const desc = isTheOne ? "1 of 1" : isUR ? "1 of 1 · Ultra Rare" : `1 of 10 · Classic`;
          return { ...nft, image: info.image, name: info.title, description: desc };
        }
      }
      // VIP CDs — check before generic localImageMap
      if (VCEEZY_VIP_GREEN_TOKENS.includes(nft.tokenId)) {
        return { ...nft, image: "/images/v1/special/vip-green.png", name: "VIP Membership Green", description: "1 of 10" };
      }
      if (VCEEZY_VIP_SILVER_TOKENS.includes(nft.tokenId)) {
        return { ...nft, image: "/images/v1/special/vip-silver.png", name: "VIP Membership Silver", description: "1 of 15" };
      }
      // Individual V1 sub-collection tokens
      const localImage = localImageMap.get(nft.tokenId);
      if (localImage) {
        const tokenDef = [...VCEEZY_V1_CLASSIC_TOKENS, ...VCEEZY_V1_ULTRA_RARE_TOKENS, ...VCEEZY_V1_SPECIAL_TOKENS]
          .find((t) => t.id === nft.tokenId);
        return {
          ...nft,
          image: localImage,
          name: tokenDef ? tokenDef.title : nft.name,
          description: tokenDef ? `1 of ${tokenDef.mint}` : "",
        };
      }
      return nft;
    }),
    [ownedV1Nfts, localImageMap]
  );

  // Split owned V1 into actual V1 vs Special (VIP/YGMI/Vcente)
  const specialTokenIds = new Set([
    ...VCEEZY_VIP_GREEN_TOKENS,
    ...VCEEZY_VIP_SILVER_TOKENS,
    ...VCEEZY_V1_SPECIAL_TOKENS.filter((t) => t.title !== "The One").map((t) => t.id),
    ...VCEEZY_COLLAB_TOKENS.map((t) => t.id),
  ]);
  const ownedV1Only = useMemo(() => ownedV1WithImages.filter((n) => !specialTokenIds.has(n.tokenId)), [ownedV1WithImages]);
  const ownedSpecial = useMemo(() => ownedV1WithImages.filter((n) => specialTokenIds.has(n.tokenId)), [ownedV1WithImages]);

  const totalOwned = ownedV1Only.length + ownedSpecial.length + ownedV2FromCollection.length;

  // Resolve IPFS JSON metadata to get image + name
  const resolveIpfsMetadata = useCallback(async (metadataBase64: string): Promise<{ name: string; image: string } | null> => {
    try {
      const decoded = atob(metadataBase64);
      if (!decoded.startsWith("ipfs://") || !decoded.includes(".json")) return null;
      // Use path-style gateway (better CORS than subdomain)
      const cid = decoded.replace("ipfs://", "");
      const res = await fetchWithTimeout(`https://ipfs.io/ipfs/${cid}`);
      if (!res.ok) {
        // Fallback gateway
        const res2 = await fetchWithTimeout(`https://gateway.pinata.cloud/ipfs/${cid}`);
        if (!res2.ok) return null;
        const json = await res2.json();
        const image = json.image?.startsWith("ipfs://")
          ? `https://ipfs.io/ipfs/${json.image.replace("ipfs://", "")}`
          : json.image || "";
        return { name: json.name || "", image };
      }
      const json = await res.json();
      const image = json.image?.startsWith("ipfs://")
        ? `https://ipfs.io/ipfs/${json.image.replace("ipfs://", "")}`
        : json.image || "";
      return { name: json.name || "", image };
    } catch { return null; }
  }, []);

  // Fetch NFTs from mirror node when selecting non-V2 collections
  const fetchMirrorCollection = useCallback(async (tokenId: string) => {
    setMirrorLoading(true);
    try {
      const res = await fetch(
        `https://mainnet.mirrornode.hedera.com/api/v1/tokens/${tokenId}/nfts?limit=100&order=asc`,
        { headers: { Accept: "application/json" } }
      );
      if (!res.ok) { setMirrorNfts([]); return; }
      const data = await res.json();
      const localImage = localImageMap.get(tokenId) || "";
      const col = COLLECTIONS.find((c) => c.tokenId === tokenId);

      // If no local image, try resolving IPFS metadata for each NFT
      const rawNfts = data.nfts || [];
      let nfts: CollectionNFT[];

      if (!localImage && rawNfts.length > 0) {
        // Resolve metadata in parallel for collections with JSON metadata (like Punks)
        const totalSupply = rawNfts.length;
        const resolved = await Promise.all(
          rawNfts.map(async (nft: any) => {
            const meta = await resolveIpfsMetadata(nft.metadata);
            return {
              serialNumber: nft.serial_number,
              tokenId: nft.token_id,
              name: meta?.name || `${col?.label || ""} #${nft.serial_number}`,
              description: `#${nft.serial_number} of ${totalSupply}`,
              image: meta?.image || "",
              modelUrl: null,
              owner: nft.account_id,
              attributes: [],
            };
          })
        );
        nfts = resolved;
      } else {
        const totalSupplyLocal = col?.count || rawNfts.length;
        nfts = rawNfts.map((nft: any) => ({
          serialNumber: nft.serial_number,
          tokenId: nft.token_id,
          name: col ? `${col.label} #${nft.serial_number}` : `#${nft.serial_number}`,
          description: `#${nft.serial_number} of ${totalSupplyLocal}`,
          image: localImage,
          modelUrl: null,
          owner: nft.account_id,
          attributes: [],
        }));
      }
      setMirrorNfts(nfts);
    } catch {
      setMirrorNfts([]);
    } finally {
      setMirrorLoading(false);
    }
  }, [localImageMap, resolveIpfsMetadata]);

  // Fetch all VIP CDs across multiple token IDs
  const fetchVipCollection = useCallback(async (tokenIds: string[], localImage: string, label: string) => {
    setMirrorLoading(true);
    const total = tokenIds.length;
    try {
      const results = await Promise.all(
        tokenIds.map(async (tokenId, idx) => {
          const res = await fetch(
            `https://mainnet.mirrornode.hedera.com/api/v1/tokens/${tokenId}/nfts?limit=100&order=asc`,
            { headers: { Accept: "application/json" } }
          );
          if (!res.ok) return [];
          const data = await res.json();
          return (data.nfts || []).map((nft: any) => ({
            serialNumber: idx + 1,
            tokenId: nft.token_id,
            name: `${label} #${idx + 1}`,
            description: `#${idx + 1} of ${total}`,
            image: localImage,
            modelUrl: null,
            owner: nft.account_id,
            attributes: [],
          }));
        })
      );
      setMirrorNfts(results.flat());
    } catch {
      setMirrorNfts([]);
    } finally {
      setMirrorLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeFilter === "all" || activeFilter === "v2") return;
    void (async () => {
    if (activeFilter === "v1") {
      setMirrorLoading(true);
      // Classics: 1 per design
      const classics: CollectionNFT[] = VCEEZY_V1_CLASSIC_TOKENS.map((t, i) => ({
        serialNumber: i + 1,
        tokenId: t.id,
        name: t.title,
        description: "Classic · 10 editions",
        image: t.image,
        modelUrl: null,
        owner: "",
        attributes: [],
      }));
      // Ultra Rares: 1 each
      const ultraRares: CollectionNFT[] = VCEEZY_V1_ULTRA_RARE_TOKENS.map((t, i) => ({
        serialNumber: 100 + i + 1,
        tokenId: t.id,
        name: t.title,
        description: "Ultra Rare · 1/1",
        image: t.image,
        modelUrl: null,
        owner: "",
        attributes: [],
      }));
      // The One
      const theOne = VCEEZY_V1_SPECIAL_TOKENS.find((t) => t.title === "The One");
      const specials: CollectionNFT[] = theOne ? [{
        serialNumber: 111,
        tokenId: theOne.id,
        name: theOne.title,
        description: "Special · 1/1",
        image: theOne.image,
        modelUrl: null,
        owner: "",
        attributes: [],
      }] : [];
      setMirrorNfts([...classics, ...ultraRares, ...specials]);
      setMirrorLoading(false);
    } else if (activeFilter === "special") {
      // 1 VIP Green, 1 VIP Silver, 1 YGMI, Vcente UR, VCEEZY Punks
      setMirrorLoading(true);
      const items: CollectionNFT[] = [
        {
          serialNumber: 1, tokenId: VCEEZY_VIP_GREEN_TOKENS[0], name: "VIP Membership Green",
          description: "1 of 10", image: "/images/v1/special/vip-green.png",
          modelUrl: null, owner: "", attributes: [],
        },
        {
          serialNumber: 1, tokenId: VCEEZY_VIP_SILVER_TOKENS[0], name: "VIP Membership Silver",
          description: "1 of 15", image: "/images/v1/special/vip-silver.png",
          modelUrl: null, owner: "", attributes: [],
        },
        ...VCEEZY_V1_SPECIAL_TOKENS
          .filter((t) => t.title !== "The One")
          .map((t) => ({
            serialNumber: 1, tokenId: t.id, name: t.title,
            description: `1 of ${t.mint}`, image: t.image,
            modelUrl: null, owner: "", attributes: [],
          })),
      ];
      // Fetch all Punks NFTs with resolved images
      const punks = VCEEZY_COLLAB_TOKENS[0];
      if (punks) {
        try {
          const res = await fetch(
            `https://mainnet.mirrornode.hedera.com/api/v1/tokens/${punks.id}/nfts?limit=100&order=asc`,
            { headers: { Accept: "application/json" } }
          );
          if (res.ok) {
            const data = await res.json();
            const allPunks = data.nfts || [];
            const totalPunks = allPunks.length;
            const resolved = await Promise.all(
              allPunks.map(async (nft: any) => {
                const meta = await resolveIpfsMetadata(nft.metadata);
                return {
                  serialNumber: nft.serial_number, tokenId: nft.token_id,
                  name: meta?.name || `VCEEZY Punks #${nft.serial_number}`,
                  description: `${nft.serial_number} of ${totalPunks}`,
                  image: meta?.image || "",
                  modelUrl: null, owner: nft.account_id, attributes: [],
                };
              })
            );
            items.push(...resolved);
          }
        } catch { /* best effort */ }
      }
      setMirrorNfts(items);
      setMirrorLoading(false);
    } else {
      const col = COLLECTIONS.find((c) => c.key === activeFilter);
      if (col) fetchMirrorCollection(col.tokenId);
    }
    })();
  }, [activeFilter, fetchMirrorCollection, fetchVipCollection, resolveIpfsMetadata]);

  const activeCollection = COLLECTIONS.find((c) => c.key === activeFilter);

  const fadeUp = {
    initial: { opacity: 0, y: 20, filter: "blur(4px)" },
    whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
    viewport: { once: true, margin: "-80px" },
    transition: { type: "spring" as const, stiffness: 100, damping: 30 },
  };

  return (
    <>
      {/* Owned NFTs section */}
      {isConnected && (
        <motion.section {...fadeUp} className="mb-12">
          <h2 className="font-heading text-2xl sm:text-3xl font-medium dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[4px] mb-2">
            <span className="dark:hidden">Your VCEEZYs</span>
            <span className="hidden dark:inline">YOUR_VCEEZY</span>
          </h2>

          {isLoading ? (
            <p className="text-text-muted text-sm tracking-normal dark:tracking-[2px] dark:uppercase">
              Loading your collection...
            </p>
          ) : totalOwned === 0 ? (
            <p className="text-text-muted text-sm tracking-normal dark:tracking-[2px] dark:uppercase">
              No VCEEZYs found in this wallet
            </p>
          ) : (
            <>
              {ownedV1Only.length > 0 && (
                <div className="mb-8">
                  <p className="text-text-muted text-xs uppercase tracking-widest mb-4">
                    V1 Collection — {ownedV1Only.length} owned
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {ownedV1Only.map((nft) => (
                      <NFTCard key={`v1-${nft.serialNumber}-${nft.tokenId}`} nft={nft} isOwned />
                    ))}
                  </div>
                </div>
              )}
              {ownedSpecial.length > 0 && (
                <div className="mb-8">
                  <p className="text-text-muted text-xs uppercase tracking-widest mb-4">
                    Special — {ownedSpecial.length} owned
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {ownedSpecial.map((nft) => (
                      <NFTCard key={`special-${nft.serialNumber}-${nft.tokenId}`} nft={nft} isOwned />
                    ))}
                  </div>
                </div>
              )}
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

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveFilter(tab.key)}
            className={`px-4 py-1.5 text-xs dark:text-sm font-medium dark:font-normal tracking-wide dark:uppercase dark:tracking-[2px] rounded-full dark:rounded-none border transition-all duration-150 ${
              activeFilter === tab.key
                ? "bg-accent text-white border-accent dark:bg-accent/10 dark:text-accent dark:border-accent/40"
                : "bg-transparent text-text-muted border-black/[0.08] dark:border-border hover:text-text-primary hover:border-border-active dark:hover:text-text-secondary dark:hover:border-border-active"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Collection grid */}
      {activeFilter === "all" ? (
        <>
          <p className="text-text-muted text-sm dark:text-sm tracking-normal dark:tracking-[2px] dark:uppercase mb-8">
            Browse the complete VCEEZY universe
          </p>
          <NFTGrid
            nfts={COLLECTION}
            ownedSerials={isConnected ? ownedV2Serials : undefined}
          />
        </>
      ) : activeFilter === "v2" ? (
        <>
          <p className="text-text-muted text-sm dark:text-sm tracking-normal dark:tracking-[2px] dark:uppercase mb-8">
            500 uniquely designed 3D NFTs — Music + Fashion + Survival on Hedera
          </p>
          <NFTGrid
            nfts={COLLECTION}
            ownedSerials={isConnected ? ownedV2Serials : undefined}
          />
        </>
      ) : mirrorLoading ? (
        <NFTGridSkeleton count={12} />
      ) : mirrorNfts.length === 0 ? (
        <p className="text-text-muted text-sm py-12">No NFTs found for this token.</p>
      ) : (
        <NFTGrid nfts={mirrorNfts} />
      )}
    </>
  );
}
