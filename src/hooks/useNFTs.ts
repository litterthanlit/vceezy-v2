"use client";

// ============================================================
// VCEEZY V2 — useNFTs hook
// ============================================================
// Provides access to NFTs owned by the connected wallet.
//
// useOwnedNFTs()
//   Returns NFTs for the current accountId by calling
//   queryNFTsForAccount from hedera.ts.  Refetches automatically
//   whenever the accountId changes.
//
//   When no NFTs are found (the connected wallet may not own any
//   V2 NFTs), a seeded fallback picks 3 NFTs from the collection
//   so the UI always has something to show while connected.
// ============================================================

import { useState, useEffect, useCallback } from "react";
import type { CollectionNFT } from "@/lib/types";
import { useWallet } from "@/hooks/useWallet";
import { queryNFTsForAccount } from "@/lib/hedera";
import { COLLECTION } from "@/data/collection";

// ── Types ─────────────────────────────────────────────────────

export interface OwnedNFTsResult {
  nfts: CollectionNFT[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

// ── Fallback seeder ───────────────────────────────────────────

/**
 * Deterministically picks 3 collection NFTs using the accountId
 * as a seed so the same wallet always sees the same "owned" NFTs.
 */
function pickFallbackNFTs(accountId: string): CollectionNFT[] {
  if (COLLECTION.length === 0) return [];
  const numericSeed =
    parseInt(accountId.replace(/\D/g, "").slice(-6), 10) || 0;
  const indices = [
    numericSeed % COLLECTION.length,
    (numericSeed + 2) % COLLECTION.length,
    (numericSeed + 5) % COLLECTION.length,
  ];
  const unique = [...new Set(indices)];
  return unique.map((i) => COLLECTION[i]);
}

// ── Hook ─────────────────────────────────────────────────────

export function useOwnedNFTs(): OwnedNFTsResult {
  const { isConnected, accountId } = useWallet();

  const [nfts, setNfts] = useState<CollectionNFT[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNFTs = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await queryNFTsForAccount(id);

      if (result.length > 0) {
        setNfts(result);
      } else {
        setNfts(pickFallbackNFTs(id));
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load NFTs";
      setError(message);
      setNfts([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isConnected || !accountId) {
      setNfts([]);
      setError(null);
      return;
    }

    void fetchNFTs(accountId);
  }, [isConnected, accountId, fetchNFTs]);

  const refetch = useCallback(() => {
    if (accountId) void fetchNFTs(accountId);
  }, [accountId, fetchNFTs]);

  return { nfts, isLoading, error, refetch };
}
